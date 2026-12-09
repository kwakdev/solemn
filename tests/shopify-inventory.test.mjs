import assert from "node:assert/strict";
import test from "node:test";
import {
  applyShopifyInventory,
  fetchShopifyInventory,
  storefrontVariantIds,
  withShopifyInventory,
} from "../src/lib/shopify-inventory.js";

const products = [
  {
    id: "jorts",
    stock: 15,
    soldOut: false,
    sizes: [
      { label: "S", stock: 5, available: true, shopifyVariantId: "111" },
      { label: "M", stock: 5, available: true, shopifyVariantId: "222" },
      { label: "L", stock: 5, available: true, shopifyVariantId: "333" },
      { label: "XL", stock: 0, available: false, shopifyVariantId: "" },
    ],
  },
];

function shopifyResponse(nodes, { ok = true, status = 200, errors } = {}) {
  return async () => ({ ok, status, json: async () => (errors ? { errors } : { data: { nodes } }) });
}

test("collects unique valid variant IDs", () => {
  assert.deepEqual(storefrontVariantIds([...products, products[0]]), ["111", "222", "333"]);
});

test("live Shopify counts replace saved stock and sold-out sizes are crossed out", () => {
  const inventory = new Map([
    ["111", { availableForSale: true, quantityAvailable: 1 }],
    ["222", { availableForSale: false, quantityAvailable: 0 }],
  ]);
  const [result] = applyShopifyInventory(products, inventory);
  assert.deepEqual(result.sizes.map((s) => [s.label, s.stock, s.available]), [
    ["S", 1, true],
    ["M", 0, false],
    ["L", 5, true], // not reported by Shopify: keeps saved stock
    ["XL", 0, false],
  ]);
  assert.equal(result.stock, 6);
  assert.equal(result.soldOut, false);
  assert.equal(products[0].sizes[0].stock, 5, "input is not mutated");
});

test("purchasable variants without a tracked count are never shown as sold out", () => {
  const inventory = new Map([["111", { availableForSale: true, quantityAvailable: null }]]);
  const [result] = applyShopifyInventory(
    [{ ...products[0], sizes: [{ ...products[0].sizes[0], stock: 0 }] }],
    inventory,
  );
  assert.equal(result.sizes[0].stock, 1);
  assert.equal(result.soldOut, false);
});

test("all sizes sold out in Shopify marks the product sold out", () => {
  const inventory = new Map(["111", "222", "333"].map((id) => [id, { availableForSale: false, quantityAvailable: 0 }]));
  const [result] = applyShopifyInventory(products, inventory);
  assert.equal(result.stock, 0);
  assert.equal(result.soldOut, true);
});

test("queries the Storefront API with variant GIDs and the access token", async () => {
  let request;
  const inventory = await fetchShopifyInventory(["111", "bad"], {
    storeUrl: "https://qa-solemn.myshopify.com",
    token: "public-token",
    apiVersion: "2026-07",
    fetchImpl: async (url, init) => {
      request = { url, init };
      return shopifyResponse([
        { id: "gid://shopify/ProductVariant/111", availableForSale: true, quantityAvailable: 3 },
        null,
      ])();
    },
  });
  assert.equal(request.url, "https://qa-solemn.myshopify.com/api/2026-07/graphql.json");
  assert.equal(request.init.headers["X-Shopify-Storefront-Access-Token"], "public-token");
  assert.deepEqual(JSON.parse(request.init.body).variables.ids, ["gid://shopify/ProductVariant/111"]);
  assert.deepEqual([...inventory], [["111", { availableForSale: true, quantityAvailable: 3 }]]);
});

test("a Shopify failure falls back to saved stock instead of breaking the catalog", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const fetchImpl of [
    shopifyResponse([], { ok: false, status: 401 }),
    shopifyResponse([], { errors: [{ message: "Access denied for quantityAvailable field" }] }),
    async () => { throw new TypeError("Failed to fetch"); },
  ]) {
    const result = await withShopifyInventory(products, {
      storeUrl: "https://qa-solemn.myshopify.com",
      token: "public-token",
      fetchImpl,
    });
    assert.equal(result, products);
  }
});

test("without a token the catalog is returned unchanged and Shopify is not called", async () => {
  const result = await withShopifyInventory(products, {
    storeUrl: "https://qa-solemn.myshopify.com",
    token: "",
    fetchImpl: () => assert.fail("should not fetch"),
  });
  assert.equal(result, products);
});

test("a token without the inventory scope still reports sold-out sizes", async (t) => {
  t.mock.method(console, "warn", () => {});
  const gid = (id) => `gid://shopify/ProductVariant/${id}`;
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      data: { nodes: [
        { id: gid("111"), availableForSale: true, quantityAvailable: null },
        { id: gid("222"), availableForSale: false, quantityAvailable: null },
      ] },
      errors: [{ message: "Access denied for quantityAvailable field" }],
    }),
  });
  const inventory = await fetchShopifyInventory(["111", "222"], {
    storeUrl: "https://qa-solemn.myshopify.com",
    token: "public-token",
    fetchImpl,
  });
  const [jorts] = applyShopifyInventory(products, inventory);
  assert.deepEqual(jorts.sizes.map((size) => size.stock), [5, 0, 5, 0]);
  assert.equal(jorts.sizes[1].available, false);
});
