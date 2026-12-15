import assert from "node:assert/strict";
import { test } from "node:test";
import { consentNote, CONSENT_VERSION, marketingConsent, normalizeEmail, normalizePhone, validateSignup } from "./marketing-signup.js";

test("normalizes Canadian and US numbers to E.164", () => {
  assert.equal(normalizePhone("416-555-1234"), "+14165551234");
  assert.equal(normalizePhone("(647) 555 1234"), "+16475551234");
  assert.equal(normalizePhone("+1 212 555 1234"), "+12125551234");
  assert.equal(normalizePhone("1.416.555.1234"), "+14165551234");
});

test("rejects numbers outside Canada and the US, or malformed input", () => {
  for (const bad of ["+44 20 7946 0958", "555-1234", "016-555-1234", "416-055-1234", "416abc1234", "", 4165551234]) {
    assert.equal(normalizePhone(bad), null, String(bad));
  }
});

test("normalizes emails and rejects ones that could break a search query", () => {
  assert.equal(normalizeEmail("  Evan@Example.COM "), "evan@example.com");
  for (const bad of ["nope", "a@b", 'a"b@example.com', "a b@example.com", "a\\b@example.com", null]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
});

test("needs at least one ticked box with a matching valid field", () => {
  assert.ok(validateSignup({}).error);
  assert.ok(validateSignup(null).error);
  assert.ok(validateSignup({ email: "a@example.com" }).error, "unticked email box");
  assert.ok(validateSignup({ phone: "4165551234", emailConsent: true, email: "a@example.com" }).error, "phone typed but box unticked");
  assert.ok(validateSignup({ emailConsent: true, email: "bad" }).error);
  assert.ok(validateSignup({ smsConsent: true, phone: "123" }).error);
  assert.ok(validateSignup({ smsConsent: "true", phone: "4165551234" }).error, "consent must be a real true");
  assert.deepEqual(validateSignup({ emailConsent: true, email: "A@example.com" }), { email: "a@example.com", phone: null });
  assert.deepEqual(validateSignup({ smsConsent: true, phone: "4165551234" }), { email: null, phone: "+14165551234" });
  assert.deepEqual(
    validateSignup({ emailConsent: true, email: "a@example.com", smsConsent: true, phone: "4165551234" }),
    { email: "a@example.com", phone: "+14165551234" },
  );
});

test("builds Shopify consent and a consent note", () => {
  const now = new Date("2026-12-15T04:00:00Z");
  assert.deepEqual(marketingConsent(now), {
    marketingState: "SUBSCRIBED",
    marketingOptInLevel: "SINGLE_OPT_IN",
    consentUpdatedAt: "2026-12-15T04:00:00.000Z",
  });
  const note = consentNote({ email: "a@example.com", phone: "+14165551234", now });
  assert.match(note, /email and SMS/);
  assert.match(note, new RegExp(CONSENT_VERSION));
});
