import { useEffect, useRef, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import ProductGallery from "../ProductGallery";
import { ShippingInformation, instagramHandle } from "../StoreInformation";
import ProductPrice from "../components/ProductPrice";
import { isShopifyVariantId } from "../lib/checkout";
import { addToCartData, trackPixel, viewContentData } from "../lib/meta-pixel";
import { useAdConsent } from "../lib/use-ad-consent";

export default function ProductPage({
  addToCart,
  loading = false,
  products,
}) {
  const { productSlug } =
    useParams();

  return (
    <ProductPageDetails
      key={productSlug}
      productSlug={productSlug}
      addToCart={addToCart}
      loading={loading}
      products={products}
    />
  );
}

function ProductPageDetails({
  addToCart,
  loading,
  products,
  productSlug,
}) {
  const product = products.find(
    (item) =>
      item.slug === productSlug,
  );

  const [
    selectedSize,
    setSelectedSize,
  ] = useState("");

  const [quantity, setQuantity] =
    useState(1);

  const [
    addedMessage,
    setAddedMessage,
  ] = useState("");

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }, [productSlug]);

  const productName = product?.name;
  useEffect(() => {
    document.title = productName
      ? `${productName} | Solemn Memory`
      : loading ? "Solemn Memory" : "Product not found | Solemn Memory";
  }, [productName, loading]);

  // Report the view once, when the product has loaded and cookies are accepted.
  const adConsent = useAdConsent();
  const viewReported = useRef(false);
  useEffect(() => {
    if (!product || adConsent !== "granted" || viewReported.current) return;
    viewReported.current = trackPixel("ViewContent", viewContentData(product));
  }, [product, adConsent]);

  if (!product && loading) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-white px-6 text-center">
        <p className="text-xl" role="status">
          Loading…
        </p>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
        <h1 className="text-4xl">
          Product not found
        </h1>

        <NavLink
          to="/shop"
          className="mt-8 text-xl text-[#0F4C81] underline underline-offset-4"
        >
          Return to shop
        </NavLink>
      </section>
    );
  }

  const availableSizes =
    product.sizes.filter(
      (size) => size.available,
    );

  const selectedSizeDetails =
    product.sizes.find(
      (size) =>
        size.label === selectedSize,
    );

  const selectedStock =
    selectedSizeDetails?.stock ?? 0;

  const checkoutUnavailable = selectedSize !== "" &&
    !isShopifyVariantId(selectedSizeDetails?.shopifyVariantId);
  const cannotPurchase =
    product.soldOut ||
    availableSizes.length === 0 ||
    selectedStock === 0 ||
    checkoutUnavailable ||
    quantity > selectedStock ||
    selectedSize === "";

  function decreaseQuantity() {
    setQuantity(
      (currentQuantity) =>
        Math.max(
          1,
          currentQuantity - 1,
        ),
    );
  }

  function increaseQuantity() {
    setQuantity(
      (currentQuantity) =>
        Math.min(
          Math.max(1, selectedStock),
          currentQuantity + 1,
        ),
    );
  }

  function handleAddToCart() {
    if (cannotPurchase) {
      return;
    }

    const error = addToCart(
      product,
      selectedSize,
      quantity,
    );

    if (error) {
      setAddedMessage(error);
      return;
    }

    trackPixel("AddToCart", addToCartData(product, selectedSize, quantity));
    setAddedMessage(
      `${quantity} × ${product.name}, size ${selectedSize}, added to cart.`,
    );
  }

  return (
    <section className="min-h-screen bg-white px-4 pb-20 pt-24 sm:px-[5vw] sm:pb-24 sm:pt-[calc(3vh+7rem)] lg:pl-[18vw]">
      <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)] lg:gap-16">
        <ProductGallery
          key={product.images.join("|")}
          images={product.images}
          name={product.name}
        />

        <aside className="lg:sticky lg:top-[calc(3vh+7rem+var(--announcement-h,0px))] lg:self-start">
          <NavLink
            to="/shop"
            className="mb-8 inline-block text-sm text-[#0F4C81]/80 no-underline transition-opacity hover:opacity-50"
          >
            ← Back to shop
          </NavLink>

          <h1 className="text-2xl leading-relaxed sm:text-3xl">
            {product.name}
          </h1>

          <ProductPrice product={product} className="mt-3 text-xl" />

          <div className="mt-10">
            <p id="size-label" className="mb-4 text-lg">
              Size
            </p>

            <div role="group" aria-labelledby="size-label" className="grid grid-cols-4 gap-3">
              {product.sizes.map(
                (size) => {
                  const isSelected =
                    selectedSize ===
                    size.label;

                  return (
                    <button
                      key={size.label}
                      type="button"
                      disabled={
                        !size.available
                      }
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedSize(
                          size.label,
                        );
                        setQuantity(1);

                        setAddedMessage(
                          "",
                        );
                      }}
                      className={`relative border px-4 py-3 text-lg transition ${
                        !size.available
                          ? "cursor-not-allowed border-black/20 text-[#0F4C81]/25 line-through"
                          : isSelected
                            ? "border-black bg-black text-white"
                            : "border-black bg-white text-[#0F4C81] hover:bg-black hover:text-white"
                      }`}
                    >
                      {size.label}
                      {!size.available && (
                        <span className="sr-only">, sold out</span>
                      )}
                    </button>
                  );
                },
              )}
            </div>

            {selectedSize &&
              selectedStock > 0 &&
              selectedStock <= 3 && (
                <p className="mt-4 text-sm uppercase tracking-[0.14em]">
                  Only {selectedStock} left
                  in size {selectedSize}
                </p>
              )}
          </div>

          <div className="mt-8">
            <p id="quantity-label" className="mb-4 text-lg">
              Quantity
            </p>

            <div role="group" aria-labelledby="quantity-label" className="flex w-fit items-center border border-black">
              <button
                type="button"
                onClick={
                  decreaseQuantity
                }
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-white disabled:hover:text-[#0F4C81]"
              >
                −
              </button>

              <span aria-live="polite" className="flex h-12 min-w-12 items-center justify-center border-x border-black px-4 text-lg">
                {quantity}
              </span>

              <button
                type="button"
                onClick={
                  increaseQuantity
                }
                disabled={
                  selectedSize === "" ||
                  quantity >=
                    selectedStock
                }
                aria-label="Increase quantity"
                className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-white disabled:hover:text-[#0F4C81]"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={cannotPurchase}
            onClick={handleAddToCart}
            className={`mt-8 w-full border border-black px-6 py-4 text-lg transition ${
              cannotPurchase
                ? "cursor-not-allowed bg-neutral-200 text-[#0F4C81]/40"
                : "bg-black text-white hover:bg-white hover:text-[#0F4C81]"
            }`}
          >
            {product.soldOut ||
            availableSizes.length ===
              0
              ? "Sold out"
              : selectedSize === ""
                ? "Select a size"
                : checkoutUnavailable
                  ? "Checkout unavailable"
                : "Add to cart"}
          </button>

          {checkoutUnavailable && (
            <p className="mt-3 text-sm leading-6" role="status">
              This size is not available for online checkout yet. Please message us on Instagram @{instagramHandle}.
            </p>
          )}

          <div role="status" className="text-sm leading-6">
            {addedMessage && <p className="mt-5">{addedMessage}</p>}
          </div>

          {addedMessage && (
            <div>
              <NavLink
                to="/cart"
                className="mt-3 inline-block text-sm text-[#0F4C81] underline underline-offset-4"
              >
                View cart
              </NavLink>
            </div>
          )}

          <div className="mt-12 border-t border-[#0F4C81]/40">
            <details className="product-information border-b border-[#0F4C81]/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg">
                Product Description
                <span className="product-information-toggle" aria-hidden="true" />
              </summary>
              <div className="space-y-4 pb-6 text-sm leading-7 sm:text-base">
                {product.description.map((detail, index) => (
                  <p key={`${index}-${detail}`}>{detail}</p>
                ))}
              </div>
            </details>
            <details className="product-information border-b border-[#0F4C81]/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg">
                Shipping
                <span className="product-information-toggle" aria-hidden="true" />
              </summary>
              <div className="pb-6 text-sm leading-7 sm:text-base">
                <ShippingInformation />
              </div>
            </details>
          </div>
        </aside>
      </div>
    </section>
  );
}
