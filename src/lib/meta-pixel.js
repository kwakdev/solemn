import { getAdConsent } from "./ad-consent.js";
import { isShopifyVariantId } from "./checkout.js";
import { STORE_CURRENCY } from "./money.js";

// Public by design: every visitor's browser sends it to Meta.
export const META_PIXEL_ID = "1600165703959672";

// Its domain must stay in the Content-Security-Policy in vercel.json.
const SCRIPT_URL = "https://connect.facebook.net/en_US/fbevents.js";

// Purchases are not tracked here: they happen on Shopify's checkout.

// Shopify's catalog for Meta lists each size by its variant ID, so ads can
// only be matched to products when events use the same IDs.
function contentDetails(lines) {
  const contents = lines
    .filter((line) => isShopifyVariantId(line.id))
    .map(({ id, quantity }) => ({ id, quantity }));
  if (!contents.length) return {};
  return { content_type: "product", content_ids: contents.map((line) => line.id), contents };
}

export function viewContentData(product) {
  return {
    content_name: product.name,
    ...contentDetails(product.sizes.map((size) => ({ id: size.shopifyVariantId, quantity: 1 }))),
    value: product.priceValue,
    currency: STORE_CURRENCY,
  };
}

export function addToCartData(product, sizeLabel, quantity) {
  const size = product.sizes.find((entry) => entry.label === sizeLabel);
  return {
    content_name: product.name,
    ...contentDetails([{ id: size?.shopifyVariantId, quantity }]),
    value: Math.round(product.priceValue * 100 * quantity) / 100,
    currency: STORE_CURRENCY,
  };
}

export function initiateCheckoutData(cart) {
  return {
    ...contentDetails(cart.items.map((item) => ({ id: item.shopifyVariantId, quantity: item.quantity }))),
    num_items: cart.items.reduce((total, item) => total + item.quantity, 0),
    value: cart.subtotal,
    currency: STORE_CURRENCY,
  };
}

// Meta's standard loader, written out so it needs no inline script.
function loadPixel() {
  if (window.fbq) return;
  const fbq = function (...args) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  // The site reports its own page views, so /admin is never included.
  fbq.disablePushState = true;
  // Without this, Meta's script drops every page view after the first one.
  fbq.allowDuplicatePageViews = true;
  window.fbq = fbq;
  window._fbq ??= fbq;

  // Off: Meta's automatic collection of button clicks and page metadata.
  fbq("set", "autoConfig", false, META_PIXEL_ID);
  fbq("init", META_PIXEL_ID);

  const script = document.createElement("script");
  script.async = true;
  script.src = SCRIPT_URL;
  document.head.append(script);
}

// Sends an event if the visitor allows ad cookies, and says whether it did.
// Development builds never report to the real pixel.
export function trackPixel(event, data) {
  if (!import.meta.env.PROD || getAdConsent() !== "granted") return false;
  loadPixel();
  window.fbq("consent", "grant");
  window.fbq("track", event, data);
  return true;
}

// Run when the visitor turns ad cookies off: stops the pixel and removes the
// cookies it set, which can sit on any parent of this hostname.
export function stopPixel() {
  window.fbq?.("consent", "revoke");
  const labels = window.location.hostname.split(".");
  const domains = labels.map((_, index) => `; domain=.${labels.slice(index).join(".")}`);
  for (const name of ["_fbp", "_fbc"]) {
    for (const domain of ["", ...domains]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}
