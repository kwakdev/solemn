// The currency the Shopify store charges in. Every price on the site is
// shown with this code so shoppers know exactly what they will pay.
export const STORE_CURRENCY = "CAD";

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: STORE_CURRENCY,
  currencyDisplay: "narrowSymbol",
});

// formatMoney(45) -> "$45.00 CAD"
export function formatMoney(amount) {
  return `${formatter.format(Number(amount) || 0)} ${STORE_CURRENCY}`;
}

export function formatCents(cents) {
  return formatMoney((Number(cents) || 0) / 100);
}
