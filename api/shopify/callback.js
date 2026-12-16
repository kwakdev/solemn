import { storeDomain } from "../subscribe.js";
import { readCookie, STATE_COOKIE, verifyShopifyHmac, verifyState } from "../../src/lib/shopify-oauth.js";

// Step 2 of the one-time install: Shopify sends the owner back here after
// they approve the app. We check the request really came from Shopify for
// our store, swap the code for an offline Admin API token, and show it once
// so the owner can paste it into Vercel as SHOPIFY_ADMIN_ACCESS_TOKEN.
// The token is never stored or logged here.

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
  "Set-Cookie": `${STATE_COOKIE}=; Path=/api/shopify; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function page(status, title, body) {
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>` +
      `<body style="font-family:Georgia,serif;color:#0F4C81;max-width:40rem;margin:4rem auto;padding:0 1.25rem;line-height:1.6">` +
      `<h1 style="font-weight:normal">${escapeHtml(title)}</h1>${body}</body></html>`,
    { status, headers },
  );
}

export async function GET(request) {
  const url = new URL(request.url);
  const params = url.searchParams;
  const shop = storeDomain();
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const secret = process.env.SHOPIFY_CLIENT_SECRET;

  if (!shop || !clientId || !secret) {
    return page(503, "Not set up", "<p>Set SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in Vercel first.</p>");
  }
  if (params.get("shop") !== shop || !verifyShopifyHmac(params, secret)) {
    return page(400, "Couldn't verify Shopify", "<p>This link didn't come from your Shopify store. Start again from /api/shopify/install.</p>");
  }
  if (!verifyState(params.get("state"), readCookie(request.headers.get("cookie"), STATE_COOKIE), secret)) {
    return page(400, "Link expired", "<p>Start again from /api/shopify/install in this same browser.</p>");
  }

  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: secret, code: params.get("code") }),
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  const result = response ? await response.json().catch(() => ({})) : {};
  if (!response?.ok || !result.access_token) {
    console.error(`Shopify code exchange failed: ${response?.status ?? "network"}`);
    return page(502, "Shopify didn't give a token", "<p>Try again from /api/shopify/install. If it keeps failing, check the app's Client ID and secret in Vercel.</p>");
  }

  return page(
    200,
    "Shopify connected",
    `<p>Copy this token. It is shown only this once.</p>` +
      `<p><code style="display:block;word-break:break-all;padding:.75rem;border:1px solid #0F4C81">${escapeHtml(result.access_token)}</code></p>` +
      `<p>Granted scopes: ${escapeHtml(result.scope || "unknown")}</p>` +
      `<ol><li>In Vercel, go to Settings → Environment Variables and add <b>SHOPIFY_ADMIN_ACCESS_TOKEN</b> with this value (Production).</li>` +
      `<li>Redeploy the latest deployment.</li><li>Close this page.</li></ol>`,
  );
}
