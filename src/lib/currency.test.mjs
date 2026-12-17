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

test("converts CAD amounts with the currency code", () => {
  const rates = { USD: 0.7, JPY: 110.5, EUR: 0.6 };
  assert.equal(formatConverted(45, "CAD", rates), "$45.00 CAD");
  assert.equal(formatConverted(45, "USD", rates), "$31.50 USD");
  assert.equal(formatConverted(45, "JPY", rates), "¥4,973 JPY");
  assert.equal(formatConverted(10, "EUR", rates), "€6.00 EUR");
});

test("falls back to CAD when a rate is missing or bad", () => {
  assert.equal(formatConverted(45, "USD", {}), "$45.00 CAD");
  assert.equal(formatConverted(45, "USD", { USD: 0 }), "$45.00 CAD");
  assert.equal(formatConverted(45, "USD", null), "$45.00 CAD");
});

test("Israel is not offered, so Israeli visitors keep the CAD default", () => {
  assert.equal(findCountry("IL"), null);
  assert.ok(!COUNTRIES.some((country) => country.currency === "ILS"));
});
