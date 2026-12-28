import assert from "node:assert/strict";
import test from "node:test";
import { browserOptsOut, getAdConsent, setAdConsent, subscribeToAdConsent } from "./ad-consent.js";
import { addToCartData, initiateCheckoutData, viewContentData } from "./meta-pixel.js";

const product = {
  name: "Hoodie",
  priceValue: 19.99,
  sizes: [
    { label: "S", shopifyVariantId: "111" },
    { label: "M", shopifyVariantId: "222" },
    { label: "L", shopifyVariantId: "" },
  ],
};

test("a product view lists every size's Shopify variant ID with the CAD price", () => {
  assert.deepEqual(viewContentData(product), {
    content_name: "Hoodie",
    content_type: "product",
    content_ids: ["111", "222"],
    contents: [{ id: "111", quantity: 1 }, { id: "222", quantity: 1 }],
    value: 19.99,
    currency: "CAD",
  });
});

test("a product without variant IDs is still reported, without IDs", () => {
  const data = viewContentData({ ...product, sizes: [product.sizes[2]] });
  assert.deepEqual(data, { content_name: "Hoodie", value: 19.99, currency: "CAD" });
});

test("add to cart reports the chosen size and the total for the quantity", () => {
  const data = addToCartData(product, "M", 3);
  assert.deepEqual(data.contents, [{ id: "222", quantity: 3 }]);
  assert.equal(data.value, 59.97);
});

test("checkout reports every cart line and the subtotal", () => {
  const data = initiateCheckoutData({
    subtotal: 79.96,
    items: [
      { shopifyVariantId: "111", quantity: 1 },
      { shopifyVariantId: "222", quantity: 3 },
    ],
  });
  assert.deepEqual(data.content_ids, ["111", "222"]);
  assert.equal(data.num_items, 4);
  assert.equal(data.value, 79.96);
});

test("privacy signals count as opting out", () => {
  assert.equal(browserOptsOut({ globalPrivacyControl: true }), true);
  assert.equal(browserOptsOut({ doNotTrack: "1" }), true);
  assert.equal(browserOptsOut({ doNotTrack: null }), false);
});

test("ad cookies are on until turned off, ignore bad values and tell listeners", () => {
  let calls = 0;
  const unsubscribe = subscribeToAdConsent(() => { calls += 1; });
  assert.equal(getAdConsent(), "granted");
  setAdConsent("maybe");
  assert.equal(getAdConsent(), "granted");
  setAdConsent("denied");
  assert.equal(getAdConsent(), "denied");
  setAdConsent("granted");
  assert.equal(getAdConsent(), "granted");
  assert.equal(calls, 2);
  unsubscribe();
});
