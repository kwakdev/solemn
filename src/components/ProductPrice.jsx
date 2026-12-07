import { useCurrency } from "../lib/currency-context";

export default function ProductPrice({ product, className = "" }) {
  const { formatPrice } = useCurrency();
  const onSale = product.salePriceCents != null;

  return (
    <p className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 ${className}`}>
      {onSale && <span className="sr-only">Sale price</span>}
      <span className={onSale ? "text-red-700" : undefined}>{formatPrice(product.priceValue)}</span>
      {onSale && (
        <>
          <span className="sr-only">Regular price</span>
          <del className="text-[#0F4C81]/60">{formatPrice(product.regularPriceValue)}</del>
          <span className="w-full text-xs uppercase tracking-[0.15em]">On sale</span>
        </>
      )}
    </p>
  );
}
