import test from "node:test";
import assert from "node:assert/strict";
import { COUNTRIES, countryLabel, findCountry, formatConverted } from "./currency.js";

test("picker labels match the Shopify style", () => {
  assert.equal(countryLabel(findCountry("ca")), "Canada | CAD $");
  assert.equal(countryLabel(findCountry("GB")), "United Kingdom | GBP £");
  assert.equal(countryLabel(findCountry("US")), "United States | USD $");
});

test("unknown countries are not found", () => {
  assert.equal(findCountry("XX"), null);
  assert.equal(findCountry(undefined), null);
});

test("every country code is unique and two letters", () => {
  const codes = COUNTRIES.map((country) => country.code);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.every((code) => /^[A-Z]{2}$/.test(code)));
});

test("converts USD amounts with the currency code", () => {
  const rates = { CAD: 1.4, JPY: 150.5, EUR: 0.9 };
  assert.equal(formatConverted(45, "USD", rates), "$45.00 USD");
  assert.equal(formatConverted(45, "CAD", rates), "$63.00 CAD");
  assert.equal(formatConverted(45, "JPY", rates), "¥6,773 JPY");
  assert.equal(formatConverted(10, "EUR", rates), "€9.00 EUR");
});

test("falls back to USD when a rate is missing or bad", () => {
  assert.equal(formatConverted(45, "CAD", {}), "$45.00 USD");
  assert.equal(formatConverted(45, "CAD", { CAD: 0 }), "$45.00 USD");
  assert.equal(formatConverted(45, "CAD", null), "$45.00 USD");
});
