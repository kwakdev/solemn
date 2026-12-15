import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST } from "../api/subscribe.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.OMNISEND_API_KEY;
});

function request(body, headers = {}) {
  return new Request("https://example.test/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("says signups are closed when no Omnisend key is set", async () => {
  const response = await POST(request({ phone: "4165551234", consent: true }));
  assert.equal(response.status, 503);
});

test("refuses a signup without consent and never calls Omnisend", async () => {
  process.env.OMNISEND_API_KEY = "test-key";
  globalThis.fetch = () => assert.fail("Omnisend should not be called");
  const response = await POST(request({ phone: "4165551234", consent: false }));
  assert.equal(response.status, 400);
});

test("quietly drops bot submissions that fill the hidden field", async () => {
  process.env.OMNISEND_API_KEY = "test-key";
  globalThis.fetch = () => assert.fail("Omnisend should not be called");
  const response = await POST(request({ phone: "4165551234", consent: true, website: "spam" }));
  assert.equal(response.status, 200);
});

test("sends the subscriber and consent record to Omnisend", async () => {
  process.env.OMNISEND_API_KEY = "test-key";
  let sent;
  globalThis.fetch = async (url, init) => {
    sent = { url, init };
    return new Response("{}", { status: 201 });
  };
  const response = await POST(request(
    { phone: "(416) 555-1234", consent: true },
    { "x-forwarded-for": "203.0.113.5, 10.0.0.1", "user-agent": "Test" },
  ));
  assert.equal(response.status, 200);
  assert.equal(sent.url, "https://api.omnisend.com/api/contacts");
  assert.equal(sent.init.headers.Authorization, "Omnisend-API-Key test-key");
  const body = JSON.parse(sent.init.body);
  assert.equal(body.identifiers[0].id, "+14165551234");
  assert.equal(body.identifiers[0].consent.ip, "203.0.113.5");
});

test("reports a friendly error when Omnisend fails", async () => {
  process.env.OMNISEND_API_KEY = "test-key";
  globalThis.fetch = async () => new Response("bad", { status: 400 });
  const original = console.error;
  console.error = () => {};
  try {
    const response = await POST(request({ phone: "4165551234", consent: true }));
    assert.equal(response.status, 502);
  } finally {
    console.error = original;
  }
});
