import { STORE_CURRENCY, formatMoney } from "./money.js";

// Countries shoppers can pick in the "Country/region" menu, with the currency
// we show prices in for each. Checkout is always charged in STORE_CURRENCY;
// any other currency is a display-only estimate.
export const COUNTRIES = [
  { code: "AU", name: "Australia", currency: "AUD" },
  { code: "AT", name: "Austria", currency: "EUR" },
  { code: "BE", name: "Belgium", currency: "EUR" },
  { code: "BR", name: "Brazil", currency: "BRL" },
  { code: "CA", name: "Canada", currency: "CAD" },
  { code: "CN", name: "China", currency: "CNY" },
  { code: "CZ", name: "Czechia", currency: "CZK" },
  { code: "DK", name: "Denmark", currency: "DKK" },
  { code: "FI", name: "Finland", currency: "EUR" },
  { code: "FR", name: "France", currency: "EUR" },
  { code: "DE", name: "Germany", currency: "EUR" },
  { code: "GR", name: "Greece", currency: "EUR" },
  { code: "HK", name: "Hong Kong SAR", currency: "HKD" },
  { code: "IN", name: "India", currency: "INR" },
  { code: "ID", name: "Indonesia", currency: "IDR" },
  { code: "IE", name: "Ireland", currency: "EUR" },
  { code: "IL", name: "Israel", currency: "ILS" },
  { code: "IT", name: "Italy", currency: "EUR" },
  { code: "JP", name: "Japan", currency: "JPY" },
  { code: "MY", name: "Malaysia", currency: "MYR" },
  { code: "MX", name: "Mexico", currency: "MXN" },
  { code: "NL", name: "Netherlands", currency: "EUR" },
  { code: "NZ", name: "New Zealand", currency: "NZD" },
  { code: "NO", name: "Norway", currency: "NOK" },
  { code: "PH", name: "Philippines", currency: "PHP" },
  { code: "PL", name: "Poland", currency: "PLN" },
  { code: "PT", name: "Portugal", currency: "EUR" },
  { code: "SG", name: "Singapore", currency: "SGD" },
  { code: "ZA", name: "South Africa", currency: "ZAR" },
  { code: "KR", name: "South Korea", currency: "KRW" },
  { code: "ES", name: "Spain", currency: "EUR" },
  { code: "SE", name: "Sweden", currency: "SEK" },
  { code: "CH", name: "Switzerland", currency: "CHF" },
  { code: "TW", name: "Taiwan", currency: "TWD" },
  { code: "TH", name: "Thailand", currency: "THB" },
  { code: "TR", name: "Türkiye", currency: "TRY" },
  { code: "AE", name: "United Arab Emirates", currency: "AED" },
  { code: "GB", name: "United Kingdom", currency: "GBP" },
  { code: "US", name: "United States", currency: "USD" },
];

export const DEFAULT_COUNTRY = "CA";

const byCode = new Map(COUNTRIES.map((country) => [country.code, country]));

export function findCountry(code) {
  return byCode.get(String(code ?? "").toUpperCase()) ?? null;
}

const symbolCache = new Map();
const formatterCache = new Map();

function formatterFor(currency) {
  if (!formatterCache.has(currency)) {
    formatterCache.set(
      currency,
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
      }),
    );
  }
  return formatterCache.get(currency);
}

// currencySymbol("CAD") -> "$", currencySymbol("EUR") -> "€"
export function currencySymbol(currency) {
  if (!symbolCache.has(currency)) {
    const part = formatterFor(currency).formatToParts(0).find((entry) => entry.type === "currency");
    symbolCache.set(currency, part?.value ?? currency);
  }
  return symbolCache.get(currency);
}

// "Canada | CAD $", the label used in the picker.
export function countryLabel(country) {
  return `${country.name} | ${country.currency} ${currencySymbol(country.currency)}`;
}

export function usableRate(rates, currency) {
  if (currency === STORE_CURRENCY) return 1;
  const rate = Number(rates?.[currency]);
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

// Formats a store-currency (CAD) amount in the shopper's currency, e.g. "$32.50 USD".
// Falls back to CAD when we have no rate for that currency.
export function formatConverted(amount, currency, rates) {
  const rate = usableRate(rates, currency);
  if (currency === STORE_CURRENCY || rate === null) return formatMoney(amount);
  const converted = (Number(amount) || 0) * rate;
  return `${formatterFor(currency).format(converted)} ${currency}`;
}
