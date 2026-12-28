import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AnnouncementBar from "./components/AnnouncementBar";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { PoliciesPage } from "./StoreInformation";
import { cacheAnnouncement, loadCachedAnnouncement, normalizeAnnouncement, visibleMessages } from "./lib/announcement";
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

// How old the catalog (and its live Shopify stock) may get before a product
// page visit or returning to the tab reloads it.
const CATALOG_REFRESH_MS = 60_000;
const isStale = (loadedAt) => Date.now() - loadedAt > CATALOG_REFRESH_MS;

const PAGE_TITLES = {
  "/": "Solemn Memory",
  "/shop": "New Arrivals | Solemn Memory",
  "/shop-all": "Shop All | Solemn Memory",
  "/collection": "Collection | Solemn Memory",
  "/memories": "Memories | Solemn Memory",
  "/about": "About | Solemn Memory",
  "/policies": "Policies | Solemn Memory",
  "/cart": "Your cart | Solemn Memory",
  "/admin": "Admin | Solemn Memory",
};

// Firestore loads in its own chunk (as the catalog does), off the first paint.
async function loadAnnouncementFromFirebase() {
  if (!isFirebaseConfigured) return null;
  const { loadFirebaseAnnouncement } = await import("./lib/firebase");
  return loadFirebaseAnnouncement();
}

export default function App() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const previousPathname = useRef(pathname);
  const [savedCart] = useState(loadSavedCart);
  const [cartItems, setCartItems] =
    useState(savedCart.items);
  const [catalogReady, setCatalogReady] = useState(false);
  const [isMenuOpen, setIsMenuOpen] =
    useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(isFirebaseConfigured);
  const catalogLoadedAt = useRef(0);
  // Show the last announcement seen (or the defaults) at once, then whatever
  // Firestore holds. If Firestore can't be read, the bar keeps what it shows.
  const [announcement, setAnnouncement] = useState(() => loadCachedAnnouncement() ?? normalizeAnnouncement());
  const announcementMessages = visibleMessages(announcement);

  useEffect(() => {
    let cancelled = false;
    async function loadAnnouncement(event) {
      const next = event?.detail ?? (await loadAnnouncementFromFirebase().catch(() => null));
      if (cancelled || !next) return;
      const clean = normalizeAnnouncement(next);
      cacheAnnouncement(clean);
      setAnnouncement(clean);
    }
    loadAnnouncement();
    window.addEventListener("solemn-announcement-updated", loadAnnouncement);
    return () => {
      cancelled = true;
      window.removeEventListener("solemn-announcement-updated", loadAnnouncement);
    };
  }, []);

  useEffect(() => {
    saveCart(cartItems);
  }, [cartItems]);

  // Give every page its own title (product pages set theirs) and, after a
  // client-side navigation, move focus to the new page so screen readers
  // announce it instead of staying on the link that was used.
  useEffect(() => {
    const title = PAGE_TITLES[pathname];
    if (title) document.title = title;
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    let loaded = false;

    async function loadProducts() {
      if (!isFirebaseConfigured) {
        return;
      }

      catalogLoadedAt.current = Date.now();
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
          loaded = true;
        }
      } catch {
        // A failed background refresh keeps the catalog already on screen.
        if (!cancelled && !loaded) setCatalogReady(false);
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }

    // Stock changes in Shopify while a shopper browses, so reload it when they
    // come back to the tab after a while.
    function refreshWhenVisible() {
      if (document.visibilityState === "visible" && isStale(catalogLoadedAt.current)) loadProducts();
    }

    loadProducts();
    window.addEventListener(
      "solemn-products-updated",
      loadProducts,
    );
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      cancelled = true;
      window.removeEventListener(
        "solemn-products-updated",
        loadProducts,
      );
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  // Opening a product page shows fresh stock if the catalog is over a minute old.
  useEffect(() => {
    if (pathname.startsWith("/products/") && isStale(catalogLoadedAt.current)) {
      window.dispatchEvent(new Event("solemn-products-updated"));
    }
  }, [pathname]);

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
    <div className="solemn-font min-h-screen bg-white">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Header
        cartItemCount={cartItemCount}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
      />

      {announcementMessages.length > 0 && <AnnouncementBar messages={announcementMessages} />}

      <main id="main-content" ref={mainRef} tabIndex={-1} className="outline-none">
        {/* Keeps page content clear of the announcement bar. */}
        <div aria-hidden="true" className="h-[var(--announcement-h,0px)]" />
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
              title="New Arrivals"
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
          element={<ShopPage loading={catalogLoading} title="Shop All" twoColumns products={catalogProducts} />}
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
              title="Collection"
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
              title="Memories"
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
      </main>

      {!pathname.startsWith("/admin") && <Footer />}
    </div>
  );
}
