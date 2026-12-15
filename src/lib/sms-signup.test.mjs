import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOmnisendContact, normalizePhone, SMS_CONSENT_VERSION, validateSignup } from "./sms-signup.js";

test("normalizes Canadian and US numbers to E.164", () => {
  assert.equal(normalizePhone("416-555-1234"), "+14165551234");
  assert.equal(normalizePhone("(647) 555 1234"), "+16475551234");
  assert.equal(normalizePhone("+1 212 555 1234"), "+12125551234");
  assert.equal(normalizePhone("1.416.555.1234"), "+14165551234");
});

test("rejects numbers outside Canada and the US, or malformed input", () => {
  assert.equal(normalizePhone("+44 20 7946 0958"), null);
  assert.equal(normalizePhone("555-1234"), null);
  assert.equal(normalizePhone("016-555-1234"), null);
  assert.equal(normalizePhone("416-055-1234"), null);
  assert.equal(normalizePhone("416abc1234"), null);
  assert.equal(normalizePhone(""), null);
  assert.equal(normalizePhone(4165551234), null);
});

test("requires the consent box to be ticked", () => {
  assert.ok(validateSignup({ phone: "4165551234", consent: false }).error);
  assert.ok(validateSignup({ phone: "4165551234", consent: "true" }).error);
  assert.ok(validateSignup({ phone: "4165551234" }).error);
  assert.deepEqual(validateSignup({ phone: "4165551234", consent: true }), { phone: "+14165551234" });
  assert.ok(validateSignup({ phone: "nope", consent: true }).error);
  assert.ok(validateSignup(null).error);
});

test("builds an Omnisend contact with SMS subscription and consent record", () => {
  const now = new Date("2026-12-15T04:00:00Z");
  const contact = buildOmnisendContact({ phone: "+14165551234", now, ip: "203.0.113.5", userAgent: "Test" });
  const [identifier] = contact.identifiers;
  assert.equal(identifier.type, "phone");
  assert.equal(identifier.id, "+14165551234");
  assert.deepEqual(identifier.channels.sms, { status: "subscribed", statusDate: "2026-12-15T04:00:00.000Z" });
  assert.equal(identifier.consent.createdAt, "2026-12-15T04:00:00.000Z");
  assert.equal(identifier.consent.ip, "203.0.113.5");
  assert.equal(identifier.consent.userAgent, "Test");
  assert.ok(identifier.consent.source);
  assert.equal(contact.customProperties.smsConsentVersion, SMS_CONSENT_VERSION);
});
