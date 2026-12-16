import { storeDomain } from "../subscribe.js";
import { authorizeUrl, createState, STATE_COOKIE } from "../../src/lib/shopify-oauth.js";

// Step 1 of the one-time install: send the store owner to Shopify to approve
// the app. Open https://<site>/api/shopify/install while signed in to the
// Shopify admin. Only the store in SHOPIFY_STORE_DOMAIN can be used.
export function GET(request) {
  const shop = storeDomain();
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const secret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!shop || !clientId || !secret) {
    return new Response("Set SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in Vercel first.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const origin = new URL(request.url).origin;
  const state = createState(secret);
  const location = authorizeUrl({ shop, clientId, redirectUri: `${origin}/api/shopify/callback`, state });
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      "Set-Cookie": `${STATE_COOKIE}=${state}; Path=/api/shopify; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
