import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { PoliciesPage } from "./StoreInformation";
import { loadSavedCart, saveCart } from "./lib/cart-storage";
import { loadStorefrontProducts, normalizeCatalogProduct } from "./lib/catalog";
import { cartItemKey, isShopifyVariantId, resolveCart } from "./lib/checkout";
import { isFirebaseConfigured } from "./lib/firebase-config";
import AboutPage from "./pages/AboutPage";
import CartPage from "./pages/CartPage";
import HomePage from "./pages/HomePage";
import ProductPage from "./pages/ProductPage";
import ShopPage from "./pages/ShopPage";

// The admin pulls in Firebase Auth and Storage, so only load it on /admin.
const AdminPage = lazy(() => import("./AdminPage"));
const AdminSetupPage = lazy(() =>
  import("./AdminPage").then((module) => ({ default: module.AdminSetupPage })),
);

export default function App() {
  const { pathname } = useLocation();
  const [savedCart] = useState(loadSavedCart);
  const [cartItems, setCartItems] =
    useState(savedCart.items);
  const [catalogReady, setCatalogReady] = useState(false);
  const [isMenuOpen, setIsMenuOpen] =
    useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    saveCart(cartItems);
  }, [cartItems]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      if (!isFirebaseConfigured) {
        return;
      }

      try {
        const nextProducts =
          await loadStorefrontProducts();

        if (
          !cancelled &&
          Array.isArray(nextProducts)
        ) {
          setCatalogProducts(
            nextProducts.map(
              normalizeCatalogProduct,
            ),
          );
          setCatalogReady(true);
        }
      } catch {
        if (!cancelled) setCatalogReady(false);
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }

    loadProducts();
    window.addEventListener(
      "solemn-products-updated",
      loadProducts,
    );

    return () => {
      cancelled = true;
      window.removeEventListener(
        "solemn-products-updated",
        loadProducts,
      );
    };
  }, []);

  const cartItemCount = useMemo(() => {
    return cartItems.reduce(
      (total, item) =>
        total + (Number.isSafeInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0),
      0,
    );
  }, [cartItems]);

  function addToCart(
    product,
    selectedSize,
    quantity,
  ) {
    const size = product.sizes.find((entry) => entry.label === selectedSize);
    if (!size || !isShopifyVariantId(size.shopifyVariantId)) {
      return "This size is not available for checkout yet.";
    }
    const cartKey = cartItemKey(product.id, selectedSize);
    const existingQuantity = cartItems.find((item) => item.cartKey === cartKey)?.quantity || 0;
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || existingQuantity + quantity > size.stock) {
      return `Only ${size.stock} available in this size. Review the quantity already in your cart.`;
    }

    setCartItems((currentItems) => {
      const existingItem =
        currentItems.find(
          (item) =>
            item.cartKey === cartKey,
        );

      if (existingItem) {
        return currentItems.map(
          (item) =>
            item.cartKey === cartKey
              ? {
                  ...item,
                  quantity:
                    Math.min(size.stock, item.quantity + quantity),
                }
              : item,
        );
      }

      return [
        ...currentItems,
        {
          cartKey,
          productId: String(product.id),
          size: selectedSize,
          quantity,
        },
      ];
    });
  }

  function updateCartQuantity(
    cartKey,
    newQuantity,
  ) {
    if (!Number.isSafeInteger(newQuantity)) return;
    if (newQuantity <= 0) {
      setCartItems((currentItems) =>
        currentItems.filter(
          (item) =>
            item.cartKey !== cartKey,
        ),
      );

      return;
    }

    const currentItem = resolveCart(cartItems, catalogProducts).items.find((item) => item.cartKey === cartKey);
    if (!currentItem || (newQuantity > currentItem.maxQuantity && newQuantity >= currentItem.quantity)) return;

    setCartItems((currentItems) =>
      currentItems.map((item) =>
        item.cartKey === cartKey
          ? {
              ...item,
              quantity: newQuantity,
            }
          : item,
      ),
    );
  }

  function removeFromCart(cartKey) {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) =>
          item.cartKey !== cartKey,
      ),
    );
  }

  function clearCart() {
    setCartItems([]);
  }

  return (
    <main className="solemn-font min-h-screen bg-white">
      <Header
        cartItemCount={cartItemCount}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              isMenuOpen={isMenuOpen}
            />
          }
        />

        <Route
          path="/shop"
          element={
            <ShopPage
              loading={catalogLoading}
              products={catalogProducts.filter(
                (product) =>
                  product.placement ===
                  "new_arrivals",
              )}
            />
          }
        />

        <Route
          path="/shop-all"
          element={<ShopPage loading={catalogLoading} products={catalogProducts} />}
        />

        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/contact" element={<Navigate to="/policies" replace />} />

        <Route
          path="/products/:productSlug"
          element={
            <ProductPage
              loading={catalogLoading}
              addToCart={addToCart}
              products={catalogProducts}
            />
          }
        />

        <Route
          path="/wardrobe"
          element={null}
        />

        <Route
          path="/collection"
          element={
            <ShopPage
              loading={catalogLoading}
              products={catalogProducts.filter(
                (product) =>
                  product.placement ===
                  "collection",
              )}
            />
          }
        />

        <Route
          path="/memories"
          element={
            <ShopPage
              loading={catalogLoading}
              products={catalogProducts.filter(
                (product) =>
                  product.placement ===
                  "memories",
              )}
            />
          }
        />

        <Route
          path="/about"
          element={<AboutPage />}
        />

        <Route
          path="/cart"
          element={
            <CartPage
              cartItems={cartItems}
              catalogProducts={catalogProducts}
              catalogLoading={catalogLoading}
              catalogReady={catalogReady}
              onCatalogRefreshed={(nextProducts) => {
                setCatalogProducts(nextProducts.map(normalizeCatalogProduct));
                setCatalogReady(true);
              }}
              restorationNotice={savedCart.notice}
              updateCartQuantity={
                updateCartQuantity
              }
              removeFromCart={
                removeFromCart
              }
              clearCart={clearCart}
            />
          }
        />

        <Route
          path="/admin"
          element={
            <Suspense fallback={null}>
              {isFirebaseConfigured ? <AdminPage /> : <AdminSetupPage />}
            </Suspense>
          }
        />
      </Routes>

      {!pathname.startsWith("/admin") && <Footer />}
    </main>
  );
}
