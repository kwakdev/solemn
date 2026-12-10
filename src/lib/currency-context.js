import { createContext, useContext } from "react";
import { STORE_CURRENCY, formatMoney } from "./money.js";

export const CurrencyContext = createContext({
  country: { code: "CA", name: "Canada", currency: STORE_CURRENCY },
  currency: STORE_CURRENCY,
  isEstimate: false,
  formatPrice: formatMoney,
  setCountryCode: () => {},
});

export function useCurrency() {
  return useContext(CurrencyContext);
}
