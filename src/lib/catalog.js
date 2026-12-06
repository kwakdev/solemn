import { withShopifyInventory } from "./shopify-inventory";

export const SHOPIFY_STORE_URL = import.meta.env.VITE_SHOPIFY_STORE_URL;

const SHOPIFY_INVENTORY = {
  storeUrl: SHOPIFY_STORE_URL,
  token: import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN?.trim(),
  apiVersion: import.meta.env.VITE_SHOPIFY_API_VERSION?.trim() || undefined,
};

// Catalog from Firebase with each size's stock replaced by Shopify's live count.
// The Firebase SDK is loaded on demand so it stays out of the main bundle.
export async function loadStorefrontProducts() {
  const { loadFirebaseProducts } = await import("./firebase.js");
  return withShopifyInventory(await loadFirebaseProducts(), SHOPIFY_INVENTORY);
}

export function normalizeCatalogProduct(product) {
  const sizes = (product.sizes ?? []).map((size) => {
    const stock = Math.max(0, Number(size.stock ?? (size.available ? 1 : 0)) || 0);
    return { ...size, stock, available: stock > 0 };
  });
  const stock = sizes.reduce((total, size) => total + size.stock, 0);

  return {
    ...product,
    sizes,
    images:
      product.images?.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : [],
    image: product.image ?? product.images?.[0] ?? "",
    stock,
    soldOut: stock === 0,
  };
}
