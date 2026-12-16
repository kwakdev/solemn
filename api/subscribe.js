import {
  consentNote,
  marketingConsent,
  SIGNUP_TAG,
  validateSignup,
} from "../src/lib/marketing-signup.js";

// Signs a visitor up for email and/or text marketing as a customer in the
// Shopify store, so Shopify Messaging can send to them.
//
// Environment variables (Vercel, server-side only):
//   SHOPIFY_STORE_DOMAIN       e.g. 677ab9-2.myshopify.com. Falls back to the
//                              host of VITE_SHOPIFY_STORE_URL.
//   SHOPIFY_CLIENT_ID and      From the store's app in the Shopify Dev
//   SHOPIFY_CLIENT_SECRET      Dashboard, with read_customers and
//                              write_customers scopes, installed on the store.
//   SHOPIFY_ADMIN_ACCESS_TOKEN Instead of the two above, an Admin API token
//                              (shpat_...) from an older custom app.
// None of these reach the browser, so the site's Content-Security-Policy
// needs no change.

const API_VERSION = process.env.SHOPIFY_ADMIN_API_VERSION || "2026-10";
const MAX_BODY_BYTES = 2_000;
const FAILED = "We couldn't sign you up right now. Please try again later.";

const noStore = { "Cache-Control": "private, no-store" };

function reply(status, body) {
  return Response.json(body, { status, headers: noStore });
}

export function storeDomain(env = process.env) {
  const raw = env.SHOPIFY_STORE_DOMAIN || env.VITE_SHOPIFY_STORE_URL || "";
  const host = raw.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(host) ? host : null;
}

function isConfigured(env = process.env) {
  return Boolean(
    storeDomain(env) &&
      (env.SHOPIFY_ADMIN_ACCESS_TOKEN || (env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET)),
  );
}

// Carries a short, non-secret reason code back to the browser (and the
// Vercel logs) so a failed signup can be diagnosed without server access.
class SignupError extends Error {
  constructor(code, detail) {
    super(`${code}: ${detail}`);
    this.code = code;
  }
}

// Tokens from the client credentials grant last 24 hours; keep one per warm
// function instance and refresh it a few minutes early.
let cachedToken = null;

export function resetTokenCache() {
  cachedToken = null;
}

async function accessToken(domain) {
  if (process.env.SHOPIFY_ADMIN_ACCESS_TOKEN) return process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;

  const response = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    const text = (await response.text()).slice(0, 300);
    let reason = "";
    try {
      reason = JSON.parse(text).error || "";
    } catch {
      // Shopify sometimes answers with an HTML page titled "Oauth error <reason>".
      reason = text.match(/Oauth error ([a-z_]+)/i)?.[1]?.toLowerCase() || "";
    }
    const safeReason = /^[a-z_]{1,40}$/.test(reason) ? `:${reason}` : "";
    throw new SignupError(`shopify_auth_${response.status}${safeReason}`, text);
  }
  const { access_token: value, expires_in: expiresIn = 86_399 } = await response.json();
  cachedToken = { value, expiresAt: Date.now() + (expiresIn - 300) * 1000 };
  return value;
}

async function adminGraphql(domain, token, query, variables) {
  const response = await fetch(`https://${domain}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8_000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.errors?.length) {
    const detail = JSON.stringify(result.errors || "").slice(0, 400);
    const denied = response.status === 401 || response.status === 403 || /ACCESS_DENIED|access denied|not approved/i.test(detail);
    throw new SignupError(denied ? "shopify_access_denied" : `shopify_api_${response.status}`, detail);
  }
  return result.data;
}

function throwOnUserErrors(payload, what) {
  const errors = payload?.userErrors || [];
  if (errors.length) {
    throw new SignupError("shopify_rejected", `${what}: ${errors.map((e) => e.message).join("; ").slice(0, 300)}`);
  }
}

const FIND_CUSTOMER = `query FindCustomer($query: String!) {
  customers(first: 1, query: $query) { nodes { id defaultPhoneNumber { phoneNumber } } }
}`;

const CREATE_CUSTOMER = `mutation CreateCustomer($input: CustomerInput!) {
  customerCreate(input: $input) { customer { id } userErrors { field message } }
}`;

const UPDATE_EMAIL_CONSENT = `mutation EmailConsent($input: CustomerEmailMarketingConsentUpdateInput!) {
  customerEmailMarketingConsentUpdate(input: $input) { userErrors { field message } }
}`;

const UPDATE_SMS_CONSENT = `mutation SmsConsent($input: CustomerSmsMarketingConsentUpdateInput!) {
  customerSmsMarketingConsentUpdate(input: $input) { userErrors { field message } }
}`;

const SET_PHONE = `mutation SetPhone($input: CustomerInput!) {
  customerUpdate(input: $input) { userErrors { field message } }
}`;

const ADD_TAGS = `mutation AddTags($id: ID!, $tags: [String!]!) {
  tagsAdd(id: $id, tags: $tags) { userErrors { field message } }
}`;

async function findCustomer(domain, token, field, value) {
  // validateSignup only lets through emails and E.164 numbers without quotes.
  const data = await adminGraphql(domain, token, FIND_CUSTOMER, { query: `${field}:"${value}"` });
  const node = data?.customers?.nodes?.[0];
  return node ? { id: node.id, hasPhone: Boolean(node.defaultPhoneNumber?.phoneNumber) } : null;
}

async function subscribeSms(domain, token, id, consent) {
  const data = await adminGraphql(domain, token, UPDATE_SMS_CONSENT, {
    input: { customerId: id, smsMarketingConsent: consent },
  });
  throwOnUserErrors(data?.customerSmsMarketingConsentUpdate, "SMS consent update failed");
}

/**
 * Records the consent in Shopify: updates the customer who already has this
 * email or phone, or creates a new customer for whatever is left.
 */
export async function subscribe({ email, phone }, now = new Date()) {
  const domain = storeDomain();
  const token = await accessToken(domain);
  const consent = marketingConsent(now);
  const remaining = { email, phone };
  let emailCustomer = null;

  if (email) {
    emailCustomer = await findCustomer(domain, token, "email", email);
    const id = emailCustomer?.id;
    if (id) {
      const data = await adminGraphql(domain, token, UPDATE_EMAIL_CONSENT, {
        input: { customerId: id, emailMarketingConsent: consent },
      });
      throwOnUserErrors(data?.customerEmailMarketingConsentUpdate, "Email consent update failed");
      await adminGraphql(domain, token, ADD_TAGS, { id, tags: [SIGNUP_TAG] });
      remaining.email = null;
    }
  }

  if (phone) {
    const phoneCustomer = await findCustomer(domain, token, "phone", phone);
    if (phoneCustomer) {
      await subscribeSms(domain, token, phoneCustomer.id, consent);
      await adminGraphql(domain, token, ADD_TAGS, { id: phoneCustomer.id, tags: [SIGNUP_TAG] });
      remaining.phone = null;
    } else if (emailCustomer && !emailCustomer.hasPhone) {
      // Same person signing up for texts after email: keep one customer.
      const data = await adminGraphql(domain, token, SET_PHONE, { input: { id: emailCustomer.id, phone } });
      throwOnUserErrors(data?.customerUpdate, "Adding phone failed");
      await subscribeSms(domain, token, emailCustomer.id, consent);
      remaining.phone = null;
    }
  }

  if (remaining.email || remaining.phone) {
    const input = { tags: [SIGNUP_TAG], note: consentNote({ ...remaining, now }) };
    if (remaining.email) {
      input.email = remaining.email;
      input.emailMarketingConsent = consent;
    }
    if (remaining.phone) {
      input.phone = remaining.phone;
      input.smsMarketingConsent = consent;
    }
    const data = await adminGraphql(domain, token, CREATE_CUSTOMER, { input });
    throwOnUserErrors(data?.customerCreate, "Customer create failed");
  }
}

export async function POST(request) {
  if (!isConfigured()) {
    return reply(503, { error: "Signups aren't open yet. Please check back soon." });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "Request too large." });

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "Something went wrong. Please try again." });
  }

  // Hidden field that people never see or fill in; bots often do.
  if (body?.website) return reply(200, { ok: true });

  const { email, phone, error } = validateSignup(body);
  if (error) return reply(400, { error });

  try {
    await subscribe({ email, phone });
  } catch (err) {
    console.error(`Shopify signup failed: ${err?.message || err?.name || "Error"}`);
    const code = err instanceof SignupError ? err.code : "shopify_unreachable";
    return reply(502, { error: FAILED, code });
  }

  return reply(200, { ok: true });
}
