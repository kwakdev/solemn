// Live stock from Shopify's Storefront API. Shopify is the source of truth for
// how many units of each variant remain; the stock typed into the admin is
// only a fallback for sizes Shopify cannot report on.
import { isShopifyVariantId, normalizeShopifyStoreUrl } from "./checkout.js";

export const DEFAULT_STOREFRONT_API_VERSION = "2026-07";
const MAX_IDS_PER_REQUEST = 250;

const INVENTORY_QUERY = `query VariantInventory($ids: [ID!]!) {
  nodes(ids: $ids) {
    ... on ProductVariant { id availableForSale quantityAvailable }
  }
}`;

const variantGid = (id) => `gid://shopify/ProductVariant/${id}`;

export function storefrontVariantIds(products) {
  const ids = new Set();
  for (const product of Array.isArray(products) ? products : []) {
    for (const size of product?.sizes ?? []) {
      if (isShopifyVariantId(size?.shopifyVariantId)) ids.add(size.shopifyVariantId);
    }
  }
  return [...ids];
}

// Returns Map<variantId, { availableForSale, quantityAvailable }>. Variants that
// Shopify does not return (deleted, or not published to the storefront's sales
// channel) are absent from the map.
export async function fetchShopifyInventory(variantIds, {
  storeUrl,
  token,
  apiVersion = DEFAULT_STOREFRONT_API_VERSION,
  fetchImpl = globalThis.fetch,
}) {
  const origin = normalizeShopifyStoreUrl(storeUrl);
  if (!origin || !token) throw new Error("Shopify Storefront API is not configured.");
  if (!/^\d{4}-\d{2}$/.test(apiVersion)) throw new Error("Invalid Shopify API version.");

  const inventory = new Map();
  const ids = variantIds.filter(isShopifyVariantId);
  for (let start = 0; start < ids.length; start += MAX_IDS_PER_REQUEST) {
    const batch = ids.slice(start, start + MAX_IDS_PER_REQUEST);
    const response = await fetchImpl(`${origin}/api/${apiVersion}/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": token,
      },
      body: JSON.stringify({ query: INVENTORY_QUERY, variables: { ids: batch.map(variantGid) } }),
    });
    if (!response.ok) throw new Error(`Shopify inventory request failed (${response.status}).`);
    const payload = await response.json();
    // A token without the "unauthenticated_read_product_inventory" scope gets an
    // "access denied" error for quantityAvailable but still returns the nodes
    // with availableForSale, so sold-out sizes are still caught. Only give up
    // when Shopify sent no data at all.
    if (!Array.isArray(payload?.data?.nodes)) {
      throw new Error(`Shopify inventory request failed: ${payload?.errors?.[0]?.message ?? "no data returned"}`);
    }
    if (payload.errors?.length) {
      console.warn("Shopify reported a problem with live stock; using what it returned.", payload.errors[0]?.message);
    }
    for (const node of payload.data.nodes) {
      const id = typeof node?.id === "string" ? node.id.split("/").pop() : "";
      if (!isShopifyVariantId(id)) continue;
      inventory.set(id, {
        availableForSale: node.availableForSale === true,
        quantityAvailable: Number.isSafeInteger(node.quantityAvailable) ? node.quantityAvailable : null,
      });
    }
  }
  return inventory;
}

// Shopify reports quantityAvailable <= 0 (or null) for variants that are not
// inventory-tracked or that allow overselling while still being purchasable.
// In that case keep the admin-entered stock, but never show such a size as
// sold out when Shopify will sell it.
function liveStock(size, entry) {
  if (!entry) return size.stock;
  if (!entry.availableForSale) return 0;
  if (entry.quantityAvailable != null && entry.quantityAvailable > 0) return entry.quantityAvailable;
  return Math.max(1, size.stock);
}

export function applyShopifyInventory(products, inventory) {
  if (!Array.isArray(products) || !(inventory instanceof Map) || inventory.size === 0) return products;
  return products.map((product) => {
    if (!Array.isArray(product?.sizes)) return product;
    const sizes = product.sizes.map((size) => {
      const stock = liveStock(size, inventory.get(size.shopifyVariantId));
      return { ...size, stock, available: stock > 0 };
    });
    const stock = sizes.reduce((total, size) => total + size.stock, 0);
    return { ...product, sizes, stock, soldOut: stock === 0 };
  });
}

// Never let a Shopify outage or misconfiguration take the catalog down: on any
// failure the products keep their admin-entered stock. Shopify still enforces
// real availability at checkout.
export async function withShopifyInventory(products, options) {
  if (!options?.token || !Array.isArray(products)) return products;
  try {
    const inventory = await fetchShopifyInventory(storefrontVariantIds(products), options);
    return applyShopifyInventory(products, inventory);
  } catch (error) {
    console.warn("Using saved stock because live Shopify stock could not be loaded.", error);
    return products;
  }
}
