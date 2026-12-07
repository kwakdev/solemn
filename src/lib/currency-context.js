import { createContext, useContext } from "react";
import { STORE_CURRENCY, formatMoney } from "./money.js";

export const CurrencyContext = createContext({
  country: { code: "US", name: "United States", currency: STORE_CURRENCY },
  currency: STORE_CURRENCY,
  isEstimate: false,
  formatPrice: formatMoney,
  setCountryCode: () => {},
});

export function useCurrency() {
  return useContext(CurrencyContext);
}
