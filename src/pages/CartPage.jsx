import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { buildShopifyCheckoutUrl } from "../lib/checkout";
import { SHOPIFY_STORE_URL, loadStorefrontProducts } from "../lib/catalog";
import { useCurrency } from "../lib/currency-context";
import { initiateCheckoutData, trackPixel } from "../lib/meta-pixel";
import { formatMoney } from "../lib/money";
import { CheckoutPolicyNotice } from "../StoreInformation";

// Time for the checkout event to leave before the browser goes to Shopify.
const PIXEL_SEND_MS = 300;

export default function CartPage({
  cartItems,
  catalogLoading,
  catalogProducts,
  catalogReady,
  onCatalogRefreshed,
  restorationNotice,
  updateCartQuantity,
  removeFromCart,
  clearCart,
}) {
  const { formatPrice, isEstimate, currency } = useCurrency();
  const [checkoutStatus, setCheckoutStatus] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const checkoutInProgress = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const checkout = useMemo(() => buildShopifyCheckoutUrl({
    storeUrl: SHOPIFY_STORE_URL,
    cartItems,
    products: catalogProducts,
  }), [cartItems, catalogProducts]);
  const { subtotal } = checkout;
  const cannotCheckout = !catalogReady || !checkout.url || isCheckingOut;

  async function proceedToCheckout() {
    if (cannotCheckout || checkoutInProgress.current) return;
    checkoutInProgress.current = true;
    setIsCheckingOut(true);
    setCheckoutStatus("Checking current prices and availability…");
    try {
      const latestProducts = await loadStorefrontProducts();
      if (!mounted.current) return;
      if (!Array.isArray(latestProducts)) throw new Error("Catalog unavailable");
      const latest = buildShopifyCheckoutUrl({
        storeUrl: SHOPIFY_STORE_URL,
        cartItems,
        products: latestProducts,
      });
      onCatalogRefreshed(latestProducts);
      if (!latest.url) {
        setCheckoutStatus("Your cart has changed. Review the details below before checking out.");
        return;
      }
      if (latest.subtotal !== subtotal || latest.items.some((item, index) =>
        item.priceValue !== checkout.items[index]?.priceValue ||
        item.shopifyVariantId !== checkout.items[index]?.shopifyVariantId)) {
        setCheckoutStatus("Product details or prices changed. Review your updated cart, then choose Checkout again.");
        return;
      }
      setCheckoutStatus("Opening secure checkout…");
      if (trackPixel("InitiateCheckout", initiateCheckoutData(latest))) {
        await new Promise((resolve) => setTimeout(resolve, PIXEL_SEND_MS));
        if (!mounted.current) return;
      }
      window.location.assign(latest.url);
    } catch {
      if (mounted.current) setCheckoutStatus("We couldn't verify current availability. Please try Checkout again in a moment.");
    } finally {
      checkoutInProgress.current = false;
      if (mounted.current) setIsCheckingOut(false);
    }
  }

  if (cartItems.length === 0) {
    return (
      <section className="min-h-screen bg-white px-4 pb-20 pt-28 sm:px-6 sm:pt-[calc(3vh+7rem)]">
        <div className="mx-auto max-w-5xl text-center">
          <h1 className="text-4xl sm:text-5xl">
            Your cart
          </h1>

          <p className="mt-12 text-xl">
            Your cart is empty.
          </p>

          {restorationNotice && <p className="mt-4 text-sm" role="status">{restorationNotice}</p>}

          <NavLink
            to="/shop"
            className="mt-8 inline-block text-lg text-[#0F4C81] underline underline-offset-4"
          >
            Continue shopping
          </NavLink>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-white px-4 pb-20 pt-24 sm:px-[5vw] sm:pb-24 sm:pt-[calc(3vh+7rem)] lg:pl-[18vw]">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end justify-between gap-4 border-b border-black pb-5">
          <h1 className="text-3xl sm:text-5xl">
            Your cart
          </h1>

          <button
            type="button"
            onClick={clearCart}
            disabled={isCheckingOut}
            className="text-sm underline underline-offset-4 transition-opacity hover:opacity-50"
          >
            Clear cart
          </button>
        </div>

        <div className="divide-y divide-black/20">
          {checkout.items.map((item) => (
            <article
              key={item.cartKey}
              className="grid gap-5 py-7 sm:grid-cols-[160px_1fr_auto] sm:items-center sm:gap-6 sm:py-8"
            >
              <NavLink
                to={item.slug ? `/products/${item.slug}` : "/shop"}
                aria-hidden="true"
                tabIndex={-1}
                className="block max-w-[220px] bg-white sm:max-w-none"
              >
                {item.image && <img
                  src={item.image}
                  alt=""
                  className="aspect-square h-full w-full object-contain"
                />}
              </NavLink>

              <div>
                <NavLink
                  to={item.slug ? `/products/${item.slug}` : "/shop"}
                  className="text-xl text-[#0F4C81] no-underline transition-opacity hover:opacity-50"
                >
                  {item.name}
                </NavLink>

                <p className="mt-2 text-sm">
                  Size: {item.size}
                </p>

                <p className="mt-2">
                  {formatPrice(item.priceValue)}
                </p>

                <button
                  type="button"
                  disabled={isCheckingOut}
                  onClick={() => {
                    removeFromCart(
                      item.cartKey,
                    );
                  }}
                  aria-label={`Remove ${item.name}, size ${item.size}, from cart`}
                  className="mt-5 text-sm underline underline-offset-4 transition-opacity hover:opacity-50"
                >
                  Remove
                </button>
              </div>

              <div role="group" aria-label={`${item.name}, size ${item.size}, quantity`} className="flex w-fit items-center border border-black">
                <button
                  type="button"
                  disabled={isCheckingOut}
                  onClick={() => {
                    updateCartQuantity(
                      item.cartKey,
                      item.quantity - 1,
                    );
                  }}
                  aria-label={`Decrease ${item.name}, size ${item.size}, quantity`}
                  className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-black hover:text-white"
                >
                  −
                </button>

                <span className="flex h-12 min-w-12 items-center justify-center border-x border-black px-4">
                  {item.quantity}
                </span>

                <button
                  type="button"
                  disabled={isCheckingOut || item.quantity >= item.maxQuantity}
                  onClick={() => {
                    updateCartQuantity(
                      item.cartKey,
                      item.quantity + 1,
                    );
                  }}
                  aria-label={`Increase ${item.name}, size ${item.size}, quantity`}
                  className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="ml-auto mt-10 max-w-md border-t border-black pt-7">
          <div className="flex items-center justify-between text-xl">
            <span>Subtotal</span>

            <span>
              {formatPrice(subtotal)}
            </span>
          </div>

          <p className="mt-4 text-sm leading-6 text-[#0F4C81]/80">
            {isEstimate && (
              <>
                Prices in {currency} are estimates. You&apos;ll be charged{" "}
                {formatMoney(subtotal)} at checkout, and your bank may convert it.{" "}
              </>
            )}
            Shipping and taxes are
            calculated at checkout.
          </p>

          <CheckoutPolicyNotice className="mt-3 text-sm leading-6 text-[#0F4C81]/80" />

          <button
            type="button"
            disabled={cannotCheckout}
            onClick={proceedToCheckout}
            aria-describedby="checkout-feedback"
            className="mt-7 w-full border border-black bg-black px-6 py-4 text-lg text-white transition hover:bg-white hover:text-[#0F4C81] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCheckingOut ? "Checking availability…" : "Checkout"}
          </button>

          <div id="checkout-feedback" className="mt-4 space-y-2 text-sm leading-6" aria-live="polite">
            {catalogLoading && <p>Loading current prices and availability…</p>}
            {!catalogLoading && !catalogReady && <p>We're unable to confirm the catalog right now. Refresh this page to try again.</p>}
            {checkoutStatus && <p>{checkoutStatus}</p>}
            {checkout.errors.map((error) => <p key={error}>{error}</p>)}
          </div>

          <NavLink
            to="/shop"
            className="mt-5 block text-center text-sm text-[#0F4C81] underline underline-offset-4"
          >
            Continue shopping
          </NavLink>
        </div>
      </div>
    </section>
  );
}
