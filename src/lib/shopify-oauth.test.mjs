import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { authorizeUrl, createState, readCookie, verifyShopifyHmac, verifyState } from "./shopify-oauth.js";

const secret = "shhh";

function signed(params) {
  const search = new URLSearchParams(params);
  const message = [...search.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("&");
  search.set("hmac", createHmac("sha256", secret).update(message).digest("hex"));
  return search;
}

test("accepts Shopify's hmac and rejects tampering", () => {
  const params = signed({ code: "abc", shop: "s.myshopify.com", state: "x", timestamp: "1" });
  assert.equal(verifyShopifyHmac(params, secret), true);
  params.set("shop", "evil.myshopify.com");
  assert.equal(verifyShopifyHmac(params, secret), false);
  assert.equal(verifyShopifyHmac(new URLSearchParams("code=1"), secret), false);
});

test("state must match the cookie and carry our signature", () => {
  const state = createState(secret);
  assert.equal(verifyState(state, state, secret), true);
  assert.equal(verifyState(state, "other", secret), false);
  assert.equal(verifyState(state, state, "wrong-secret"), false);
  assert.equal(verifyState("abc.def", "abc.def", secret), false);
});

test("reads cookies and builds the authorize link", () => {
  assert.equal(readCookie("a=1; solemn_shopify_state=x.y", "solemn_shopify_state"), "x.y");
  const url = new URL(authorizeUrl({ shop: "s.myshopify.com", clientId: "id", redirectUri: "https://site/api/shopify/callback", state: "st" }));
  assert.equal(url.host, "s.myshopify.com");
  assert.equal(url.searchParams.get("scope"), "read_customers,write_customers");
});
