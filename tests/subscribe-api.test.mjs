import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { POST, resetTokenCache, storeDomain } from "../api/subscribe.js";

const realFetch = globalThis.fetch;
const ENV_KEYS = ["SHOPIFY_STORE_DOMAIN", "SHOPIFY_CLIENT_ID", "SHOPIFY_CLIENT_SECRET", "SHOPIFY_ADMIN_ACCESS_TOKEN", "VITE_SHOPIFY_STORE_URL"];

beforeEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
  resetTokenCache();
});
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const key of ENV_KEYS) delete process.env[key];
});

function request(body) {
  return new Request("https://example.test/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function configure() {
  process.env.SHOPIFY_STORE_DOMAIN = "test-shop.myshopify.com";
  process.env.SHOPIFY_CLIENT_ID = "id";
  process.env.SHOPIFY_CLIENT_SECRET = "secret";
}

// Fake Shopify: answers the token request and GraphQL calls, and records them.
function fakeShopify({ existing = {} } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    if (url.endsWith("/admin/oauth/access_token")) {
      calls.push({ kind: "token", body: String(init.body) });
      return Response.json({ access_token: "tok", expires_in: 86399 });
    }
    const { query, variables } = JSON.parse(init.body);
    calls.push({ kind: "graphql", query, variables, token: init.headers["X-Shopify-Access-Token"] });
    if (query.includes("FindCustomer")) {
      const [field] = variables.query.split(":");
      const id = existing[field];
      return Response.json({ data: { customers: { nodes: id ? [{ id, defaultPhoneNumber: null }] : [] } } });
    }
    const name = query.match(/\{\s*(\w+)\(/)[1];
    return Response.json({ data: { [name]: { customer: { id: "gid://shopify/Customer/9" }, userErrors: [] } } });
  };
  return calls;
}

test("reads the store domain from either variable", () => {
  assert.equal(storeDomain({ SHOPIFY_STORE_DOMAIN: "abc-2.myshopify.com" }), "abc-2.myshopify.com");
  assert.equal(storeDomain({ VITE_SHOPIFY_STORE_URL: "https://abc-2.myshopify.com/" }), "abc-2.myshopify.com");
  assert.equal(storeDomain({ SHOPIFY_STORE_DOMAIN: "evil.example.com" }), null);
});

test("says signups are closed until Shopify is configured", async () => {
  const response = await POST(request({ emailConsent: true, email: "a@example.com" }));
  assert.equal(response.status, 503);
});

test("refuses a signup without consent and never calls Shopify", async () => {
  configure();
  globalThis.fetch = () => assert.fail("Shopify should not be called");
  const response = await POST(request({ phone: "4165551234" }));
  assert.equal(response.status, 400);
});

test("quietly drops bot submissions that fill the hidden field", async () => {
  configure();
  globalThis.fetch = () => assert.fail("Shopify should not be called");
  const response = await POST(request({ smsConsent: true, phone: "4165551234", website: "spam" }));
  assert.equal(response.status, 200);
});

test("creates a new customer subscribed to email and SMS", async () => {
  configure();
  const calls = fakeShopify();
  const response = await POST(request({ emailConsent: true, email: "a@example.com", smsConsent: true, phone: "(416) 555-1234" }));
  assert.equal(response.status, 200);
  assert.match(calls[0].body, /grant_type=client_credentials/);
  const create = calls.find((call) => call.query?.includes("customerCreate"));
  assert.equal(create.token, "tok");
  const { input } = create.variables;
  assert.equal(input.email, "a@example.com");
  assert.equal(input.phone, "+14165551234");
  assert.equal(input.emailMarketingConsent.marketingState, "SUBSCRIBED");
  assert.equal(input.smsMarketingConsent.marketingState, "SUBSCRIBED");
  assert.deepEqual(input.tags, ["website signup"]);
});

test("updates consent on an existing customer instead of creating one", async () => {
  configure();
  const calls = fakeShopify({ existing: { phone: "gid://shopify/Customer/1" } });
  const response = await POST(request({ smsConsent: true, phone: "4165551234" }));
  assert.equal(response.status, 200);
  const update = calls.find((call) => call.query?.includes("customerSmsMarketingConsentUpdate"));
  assert.equal(update.variables.input.customerId, "gid://shopify/Customer/1");
  assert.ok(!calls.some((call) => call.query?.includes("customerCreate")));
});

test("adds the phone to the customer who already signed up by email", async () => {
  configure();
  const calls = fakeShopify({ existing: { email: "gid://shopify/Customer/5" } });
  const response = await POST(request({ emailConsent: true, email: "a@example.com", smsConsent: true, phone: "4165551234" }));
  assert.equal(response.status, 200);
  const setPhone = calls.find((call) => call.query?.includes("customerUpdate"));
  assert.deepEqual(setPhone.variables.input, { id: "gid://shopify/Customer/5", phone: "+14165551234" });
  const sms = calls.find((call) => call.query?.includes("customerSmsMarketingConsentUpdate"));
  assert.equal(sms.variables.input.customerId, "gid://shopify/Customer/5");
  assert.ok(!calls.some((call) => call.query?.includes("customerCreate")));
});

test("reports a friendly error when Shopify fails", async () => {
  configure();
  globalThis.fetch = async () => new Response("nope", { status: 401 });
  const original = console.error;
  console.error = () => {};
  try {
    const response = await POST(request({ emailConsent: true, email: "a@example.com" }));
    assert.equal(response.status, 502);
    assert.equal((await response.json()).code, "shopify_auth_401");
  } finally {
    console.error = original;
  }
});

test("names the reason when Shopify refuses the app", async () => {
  configure();
  const original = console.error;
  console.error = () => {};
  try {
    globalThis.fetch = async () => Response.json({ error: "shop_not_permitted" }, { status: 400 });
    let response = await POST(request({ emailConsent: true, email: "a@example.com" }));
    assert.equal((await response.json()).code, "shopify_auth_400:shop_not_permitted");

    globalThis.fetch = async () => new Response("<html><title>400 - Oauth error app_not_installed</title></html>", { status: 400 });
    response = await POST(request({ emailConsent: true, email: "a@example.com" }));
    assert.equal((await response.json()).code, "shopify_auth_400:app_not_installed");

    resetTokenCache();
    globalThis.fetch = async (url) => url.endsWith("/access_token")
      ? Response.json({ access_token: "tok", expires_in: 86399 })
      : Response.json({ errors: [{ message: "Access denied for customers field.", extensions: { code: "ACCESS_DENIED" } }] });
    response = await POST(request({ emailConsent: true, email: "a@example.com" }));
    assert.equal((await response.json()).code, "shopify_access_denied");
  } finally {
    console.error = original;
  }
});
