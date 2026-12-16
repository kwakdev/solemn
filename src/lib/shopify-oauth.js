// One-time Shopify app install (authorization code grant), used to get an
// offline Admin API token for the email/SMS signup when the Dev Dashboard
// client credentials grant isn't available for the store.
import { Buffer } from "node:buffer";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const OAUTH_SCOPES = "read_customers,write_customers";
export const STATE_COOKIE = "solemn_shopify_state";

function safeEqualHex(a, b) {
  const left = Buffer.from(String(a), "utf8");
  const right = Buffer.from(String(b), "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Checks the hmac Shopify adds to the callback query string. */
export function verifyShopifyHmac(searchParams, secret) {
  const hmac = searchParams.get("hmac");
  if (!hmac || !secret) return false;
  const message = [...searchParams.entries()]
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const expected = createHmac("sha256", secret).update(message).digest("hex");
  return safeEqualHex(expected, hmac);
}

/** Random state plus a signature, so the callback can check it came from us. */
export function createState(secret) {
  const nonce = randomBytes(16).toString("hex");
  const signature = createHmac("sha256", secret).update(nonce).digest("hex");
  return `${nonce}.${signature}`;
}

export function verifyState(state, cookieValue, secret) {
  if (!state || !cookieValue || state !== cookieValue) return false;
  const [nonce, signature] = String(state).split(".");
  if (!nonce || !signature) return false;
  const expected = createHmac("sha256", secret).update(nonce).digest("hex");
  return safeEqualHex(expected, signature);
}

export function readCookie(header, name) {
  for (const part of String(header || "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function authorizeUrl({ shop, clientId, redirectUri, state }) {
  const url = new URL(`https://${shop}/admin/oauth/authorize`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("scope", OAUTH_SCOPES);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  return url.toString();
}
