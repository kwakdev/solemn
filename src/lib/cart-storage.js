import { normalizeSavedCart } from "./checkout";

const CART_STORAGE_KEY = "solemn-cart";

export function loadSavedCart() {
  try {
    const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);

    if (!savedCart) {
      return { items: [], notice: "" };
    }

    const parsedCart = JSON.parse(savedCart);

    if (!Array.isArray(parsedCart)) throw new Error("Invalid saved cart");
    return { items: normalizeSavedCart(parsedCart), notice: "" };
  } catch {
    return {
      items: [],
      notice: "Your saved cart could not be restored. Please add your items again.",
    };
  }
}

export function saveCart(cartItems) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  } catch {
    // The cart still works for this visit if browser storage is unavailable.
  }
}
