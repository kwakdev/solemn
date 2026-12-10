import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_COUNTRY, findCountry, formatConverted, usableRate } from "../lib/currency";
import { CurrencyContext } from "../lib/currency-context";
import { STORE_CURRENCY } from "../lib/money";

const COUNTRY_KEY = "solemn-country";
const RATES_KEY = `solemn-rates-${STORE_CURRENCY.toLowerCase()}`;
const RATES_MAX_AGE_MS = 12 * 60 * 60 * 1000;

function readStorage(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the choice just won't persist.
  }
}

function cachedRates() {
  const saved = readStorage(RATES_KEY);
  if (!saved || typeof saved.rates !== "object" || !saved.rates) return null;
  if (!(Date.now() - Number(saved.savedAt) < RATES_MAX_AGE_MS)) return null;
  return saved.rates;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

export default function CurrencyProvider({ children }) {
  // A country the shopper picked themselves always wins over IP detection.
  const [savedChoice] = useState(() => findCountry(readStorage(COUNTRY_KEY))?.code ?? null);
  const [countryCode, setCountryState] = useState(savedChoice ?? DEFAULT_COUNTRY);
  const [rates, setRates] = useState(cachedRates);

  useEffect(() => {
    if (savedChoice) return;
    let cancelled = false;
    fetchJson("/api/geo")
      .then((data) => {
        const detected = findCountry(data?.country);
        if (!cancelled && detected) setCountryState(detected.code);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [savedChoice]);

  const country = findCountry(countryCode) ?? findCountry(DEFAULT_COUNTRY);
  const needsRates = country.currency !== STORE_CURRENCY && usableRate(rates, country.currency) === null;

  useEffect(() => {
    if (!needsRates) return;
    let cancelled = false;
    fetchJson("/api/rates")
      .then((data) => {
        if (cancelled || !data?.rates || typeof data.rates !== "object") return;
        setRates(data.rates);
        writeStorage(RATES_KEY, { rates: data.rates, savedAt: Date.now() });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [needsRates]);

  const setCountryCode = useCallback((code) => {
    const next = findCountry(code);
    if (!next) return;
    setCountryState(next.code);
    writeStorage(COUNTRY_KEY, next.code);
  }, []);

  const value = useMemo(() => {
    const showingConverted =
      country.currency !== STORE_CURRENCY && usableRate(rates, country.currency) !== null;
    return {
      country,
      currency: showingConverted ? country.currency : STORE_CURRENCY,
      isEstimate: showingConverted,
      formatPrice: (amount) => formatConverted(amount, country.currency, rates),
      setCountryCode,
    };
  }, [country, rates, setCountryCode]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}
