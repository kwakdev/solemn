import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { NavLink } from "react-router-dom";
import AnnouncementEditor from "./components/AnnouncementEditor";
import EarlyAccessSwitch from "./components/EarlyAccessSwitch";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut as signOutFirebase } from "firebase/auth";
import {
  deleteFirebaseProduct,
  loadFirebaseProductOrder,
  loadFirebaseProducts,
  saveFirebaseProduct,
  saveFirebaseProductOrder,
  auth,
  uploadFirebaseProductImage,
  verifyAdmin,
  validateProductPricing,
} from "./lib/firebase-admin-client";
import { moveProduct, orderAfterSave, sortProducts } from "./lib/product-order";

const emptyProduct = {
  id: "",
  name: "",
  slug: "",
  priceCents: 0,
  salePriceCents: null,
  placement: "new_arrivals",
  description: [],
  sizes: [
    { label: "1", stock: 0, shopifyVariantId: "" },
    { label: "2", stock: 0, shopifyVariantId: "" },
    { label: "3", stock: 0, shopifyVariantId: "" },
    { label: "4", stock: 0, shopifyVariantId: "" },
  ],
  images: [],
};

const liveShopifyStock = Boolean(import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN?.trim());

const placementLabels = {
  new_arrivals: "New Arrivals",
  collection: "Shop All",
  memories: "Memories",
};

// Sections offered in the Store section dropdown. Memories is no longer
// offered, but a product already in it still shows it so saving doesn't move it.
const dropdownPlacements = ["new_arrivals", "collection"];

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function productToDraft(product) {
  return {
    ...emptyProduct,
    ...product,
    priceCents:
      product.priceCents ??
      Math.round(Number(product.priceValue ?? 0) * 100),
    description: [...(product.description ?? [])],
    sizes: (product.sizes ?? []).map((size) => ({
      label: size.label,
      stock: Number(size.stock ?? (size.available ? 1 : 0)),
      shopifyVariantId: size.shopifyVariantId ?? "",
    })),
    images: [...(product.images ?? [])],
  };
}

function errorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

const signInErrors = {
  "auth/invalid-credential": "That email and password don't match an admin account. Check both and try again.",
  "auth/invalid-login-credentials": "That email and password don't match an admin account. Check both and try again.",
  "auth/wrong-password": "That email and password don't match an admin account. Check both and try again.",
  "auth/user-not-found": "That email and password don't match an admin account. Check both and try again.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This admin account has been disabled in Firebase.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes, then try again.",
  "auth/network-request-failed": "Couldn't reach the sign-in service. Check your connection and try again.",
  "auth/operation-not-allowed": "Email/password sign-in is turned off for this Firebase project.",
  "auth/unauthorized-domain": "This website's domain isn't authorized for sign-in. Add it under Firebase Authentication > Settings > Authorized domains.",
  "auth/invalid-api-key": "The site's Firebase configuration is invalid. Check the hosting environment variables.",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "The site's Firebase configuration is invalid. Check the hosting environment variables.",
};

function signInErrorMessage(error) {
  return signInErrors[error?.code] ?? errorMessage(error, "Unable to sign in.");
}

function priceTextToCents(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
    throw new Error("Enter prices in dollars with no more than two decimal places.");
  }

  return Math.round(Number(value) * 100);
}

function AdminDashboard({ user, onSignOut }) {
  const [products, setProducts] = useState([]);
  const [draft, setDraft] = useState(emptyProduct);
  const [descriptionText, setDescriptionText] = useState("");
  const [priceText, setPriceText] = useState("");
  const [salePriceText, setSalePriceText] = useState("");
  const [saleEnabled, setSaleEnabled] = useState(false);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [orderStatus, setOrderStatus] = useState("");

  const loadProducts = useCallback(
    async () => {
      const nextProducts = await loadFirebaseProducts();
      setProducts(nextProducts ?? []);
    },
    [],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      loadProducts().catch((error) => {
        setStatus(errorMessage(error, "Unable to load products."));
      });
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [loadProducts]);

  const totalStock = useMemo(
    () =>
      draft.sizes.reduce(
        (total, size) => total + Math.max(0, Number(size.stock) || 0),
        0,
      ),
    [draft.sizes],
  );

  function startNewProduct() {
    setDraft({
      ...emptyProduct,
      sizes: emptyProduct.sizes.map((size) => ({ ...size })),
      images: [],
      description: [],
    });
    setDescriptionText("");
    setPriceText("");
    setSalePriceText("");
    setSaleEnabled(false);
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editProduct(product) {
    const nextDraft = productToDraft(product);
    setDraft(nextDraft);
    setDescriptionText(nextDraft.description.join("\n"));
    setPriceText((nextDraft.priceCents / 100).toFixed(2));
    setSalePriceText(
      nextDraft.salePriceCents == null
        ? ""
        : (nextDraft.salePriceCents / 100).toFixed(2),
    );
    setSaleEnabled(nextDraft.salePriceCents != null);
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateDraft(field, value) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateSize(index, field, value) {
    setDraft((current) => ({
      ...current,
      sizes: current.sizes.map((size, sizeIndex) =>
        sizeIndex === index
          ? {
              ...size,
              [field]:
                field === "stock"
                  ? Math.max(0, Math.floor(Number(value) || 0))
                  : value,
            }
          : size,
      ),
    }));
  }

  function addSize() {
    setDraft((current) => ({
      ...current,
      sizes: [...current.sizes, { label: "", stock: 0, shopifyVariantId: "" }],
    }));
  }

  function removeSize(index) {
    setDraft((current) => ({
      ...current,
      sizes: current.sizes.filter((_, sizeIndex) => sizeIndex !== index),
    }));
  }

  async function uploadPhotos(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0 || isDeleting) {
      return;
    }

    setIsUploading(true);
    setStatus("Uploading photos…");

    try {
      const uploaded = [];

      for (const file of files) {
        uploaded.push(await uploadFirebaseProductImage(file, user.id));
      }

      setDraft((current) => ({
        ...current,
        images: [...current.images, ...uploaded].slice(0, 10),
      }));
      setStatus(
        `${uploaded.length} photo${uploaded.length === 1 ? "" : "s"} uploaded.`,
      );
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Photo upload failed.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  // Saving a product must not change where it sits in the shop. The product
  // itself is already saved, so a failure here is reported, not thrown.
  async function keepPlace(productId) {
    try {
      const nextOrder = orderAfterSave(
        await loadFirebaseProductOrder(),
        products.map((product) => product.id),
        productId,
      );
      if (nextOrder) await saveFirebaseProductOrder(nextOrder);
      return true;
    } catch {
      return false;
    }
  }

  async function reorderProduct(product, offset) {
    if (isSaving || isUploading || isDeleting || isReordering) {
      return;
    }

    const previous = products;
    const ids = moveProduct(products.map((entry) => entry.id), product.id, offset);
    setIsReordering(true);
    setProducts(sortProducts(products, ids));
    setOrderStatus("Saving order…");

    try {
      await saveFirebaseProductOrder(ids);
      setOrderStatus(`${product.name} is now number ${ids.indexOf(product.id) + 1} in the shop.`);
      window.dispatchEvent(new Event("solemn-products-updated"));
    } catch (error) {
      setProducts(previous);
      setOrderStatus(
        error?.code === "permission-denied"
          ? "Firebase refused to save the order. The latest security rules may not be deployed yet."
          : "Couldn't save the order. Try again.",
      );
    } finally {
      setIsReordering(false);
    }
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (isSaving || isUploading || isDeleting || isReordering) {
      return;
    }

    setIsSaving(true);
    setStatus("Saving product…");

    try {
      const priceCents = priceTextToCents(priceText);
      const salePriceCents = saleEnabled
        ? priceTextToCents(salePriceText)
        : null;
      validateProductPricing(priceCents, salePriceCents);

      const payload = {
        ...draft,
        name: draft.name.trim(),
        slug: slugify(draft.slug || draft.name),
        priceCents,
        salePriceCents,
        description: descriptionText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        sizes: draft.sizes
          .map((size) => ({
            label: size.label.trim(),
            stock: Math.max(0, Math.floor(Number(size.stock) || 0)),
            shopifyVariantId: size.shopifyVariantId.trim(),
          }))
          .filter((size) => size.label),
      };

      const savedProduct = await saveFirebaseProduct(payload);
      const placeKept = await keepPlace(savedProduct.id);
      await loadProducts();
      const savedDraft = productToDraft(savedProduct);
      setDraft(savedDraft);
      setDescriptionText(savedDraft.description.join("\n"));
      setPriceText((savedDraft.priceCents / 100).toFixed(2));
      setSalePriceText(
        savedDraft.salePriceCents == null
          ? ""
          : (savedDraft.salePriceCents / 100).toFixed(2),
      );
      setSaleEnabled(savedDraft.salePriceCents != null);
      setStatus(
        placeKept
          ? "Product saved and storefront updated."
          : "Product saved, but it moved to the top of the shop because Firebase refused to save the product order. The latest security rules may not be deployed yet.",
      );
      window.dispatchEvent(new Event("solemn-products-updated"));
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Unable to save this product.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteProduct() {
    if (!draft.id || isSaving || isUploading || isDeleting) {
      return;
    }

    const productId = draft.id;
    const productName =
      products.find((product) => product.id === productId)?.name ?? draft.name;

    if (
      !window.confirm(
        `Delete "${productName}"? This will permanently remove it from the catalog and storefront. This cannot be undone.`,
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setStatus("Deleting product…");

    try {
      await deleteFirebaseProduct(productId);
      setProducts((current) =>
        current.filter((product) => product.id !== productId),
      );
      startNewProduct();
      setStatus(`"${productName}" deleted.`);
      window.dispatchEvent(new Event("solemn-products-updated"));
    } catch (error) {
      setStatus(errorMessage(error, "Unable to delete this product. Try again."));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-8 sm:pt-36">
      <div className="flex flex-col gap-6 border-b border-[#0F4C81]/20 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] opacity-80">
            Solemn Memory
          </p>
          <h1 className="mt-2 text-4xl sm:text-5xl">Product Admin</h1>
          <p className="mt-3 text-sm opacity-80">
            Signed in as {user.email}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <NavLink
            to="/shop"
            className="border border-[#0F4C81] px-5 py-3 text-sm no-underline transition hover:bg-[#0F4C81] hover:text-white"
          >
            View storefront
          </NavLink>
          <button
            type="button"
            onClick={onSignOut}
            disabled={isDeleting}
            className="text-sm underline underline-offset-4"
          >
            Sign out
          </button>
        </div>
      </div>

      <EarlyAccessSwitch />

      <AnnouncementEditor />

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <form onSubmit={saveProduct} className="space-y-9">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl">
              {draft.id ? "Edit product" : "Add product"}
            </h2>
            <button
              type="button"
              onClick={startNewProduct}
              disabled={isSaving || isUploading || isDeleting}
              className="text-sm underline underline-offset-4"
            >
              New blank product
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm">Product name</span>
              <input
                required
                value={draft.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setDraft((current) => ({
                    ...current,
                    name,
                    slug: current.id ? current.slug : slugify(name),
                  }));
                }}
                className="w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Product URL</span>
              <input
                required
                value={draft.slug}
                onChange={(event) =>
                  updateDraft("slug", slugify(event.target.value))
                }
                className="w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Regular price (CAD)</span>
              <input
                required
                type="number"
                min="0"
                max="21474836.47"
                step="0.01"
                value={priceText}
                onChange={(event) => setPriceText(event.target.value)}
                className="w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm">Store section</span>
              <select
                value={draft.placement}
                onChange={(event) =>
                  updateDraft("placement", event.target.value)
                }
                className="w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]"
              >
                {[
                  ...dropdownPlacements,
                  ...(dropdownPlacements.includes(draft.placement) ? [] : [draft.placement]),
                ].map((value) => (
                  <option key={value} value={value}>
                    {placementLabels[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="border border-[#0F4C81]/20 p-5">
            <legend className="px-2 text-xl">Sale pricing</legend>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={saleEnabled}
                onChange={(event) => setSaleEnabled(event.target.checked)}
                className="h-4 w-4 accent-[#0F4C81]"
              />
              Put this product on sale
            </label>
            {saleEnabled && (
              <div className="mt-5">
                <label className="block">
                  <span className="mb-2 block text-sm">Sale price (CAD)</span>
                  <input
                    required
                    type="number"
                    min="0"
                    max={
                      Number(priceText) > 0
                        ? (Number(priceText) - 0.01).toFixed(2)
                        : undefined
                    }
                    step="0.01"
                    value={salePriceText}
                    onChange={(event) => setSalePriceText(event.target.value)}
                    aria-describedby="sale-price-help"
                    className="w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]"
                  />
                </label>
                <p id="sale-price-help" className="mt-2 text-sm opacity-80">
                  Must be lower than the regular price. The storefront will show
                  the original price crossed out beside the sale price.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSaleEnabled(false);
                    setSalePriceText("");
                  }}
                  className="mt-4 text-sm underline underline-offset-4"
                >
                  Remove sale
                </button>
              </div>
            )}
            <p className="mt-3 text-xs opacity-80">
              Save the product to apply pricing changes.
            </p>
          </fieldset>

          <label className="block">
            <span className="mb-2 block text-sm">
              Description — one line per detail
            </span>
            <textarea
              rows="6"
              value={descriptionText}
              onChange={(event) => setDescriptionText(event.target.value)}
              className="w-full resize-y border border-[#0F4C81]/70 bg-white px-4 py-3 leading-7 focus:border-[#0F4C81]"
            />
          </label>

          <fieldset>
            <div className="flex items-end justify-between gap-4">
              <div>
                <legend className="text-xl">Sizes, stock & checkout</legend>
                <p className="mt-1 text-sm opacity-80">
                  Total stock: {totalStock}
                </p>
              </div>
              <button
                type="button"
                onClick={addSize}
                className="text-sm underline underline-offset-4"
              >
                Add size
              </button>
            </div>

            <p id="shopify-variant-help" className="mt-3 text-sm leading-6 opacity-80">
              Enter the Shopify variant ID for each size to connect checkout.
              Use the numeric ID from that variant's Shopify admin URL, not the
              parent product ID. You can save without IDs and add them later;
              checkout stays unavailable for sizes without an ID.
            </p>
            <p className="mt-2 text-sm leading-6 opacity-80">
              {liveShopifyStock
                ? "Stock syncs automatically from Shopify for sizes with a variant ID. The stock entered here is only used if Shopify can't report it. Keep prices in sync with Shopify."
                : "Keep prices and inventory in sync with Shopify. Shopify determines the final checkout price and availability."}
            </p>

            <div className="mt-4 space-y-3">
              {draft.sizes.map((size, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 border border-[#0F4C81]/15 p-3"
                >
                  <input
                    aria-label={`Size ${index + 1}`}
                    placeholder="Size"
                    value={size.label}
                    onChange={(event) =>
                      updateSize(index, "label", event.target.value)
                    }
                    className="min-w-0 border border-[#0F4C81]/70 px-4 py-3 focus:border-[#0F4C81]"
                  />
                  <input
                    aria-label={`Stock for size ${size.label || index + 1}`}
                    type="number"
                    min="0"
                    step="1"
                    value={size.stock}
                    onChange={(event) =>
                      updateSize(index, "stock", event.target.value)
                    }
                    className="min-w-0 border border-[#0F4C81]/70 px-4 py-3 focus:border-[#0F4C81]"
                  />
                  <button
                    type="button"
                    onClick={() => removeSize(index)}
                    className="px-3 text-2xl"
                    aria-label={`Remove size ${size.label || index + 1}`}
                  >
                    ×
                  </button>
                  <label className="col-span-3 block">
                    <span className="mb-2 block text-sm">
                      Shopify variant ID for size {size.label || index + 1}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[1-9][0-9]*"
                      placeholder="e.g. 46029714522309"
                      value={size.shopifyVariantId}
                      onChange={(event) =>
                        updateSize(index, "shopifyVariantId", event.target.value.trim())
                      }
                      aria-describedby="shopify-variant-help"
                      className="w-full min-w-0 border border-[#0F4C81]/70 px-4 py-3 focus:border-[#0F4C81]"
                    />
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xl">Product photos</legend>
            <p className="mt-1 text-sm opacity-80">
              Upload up to 10 JPG, PNG, GIF, or WebP images. The first photo is
              used as the main image.
            </p>

            <label className="mt-4 flex cursor-pointer items-center justify-center border border-dashed border-[#0F4C81]/70 px-5 py-8 text-center transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0F4C81] hover:bg-[#0F4C81]/5">
              <span>{isUploading ? "Uploading…" : "Choose product photos"}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={isUploading || isDeleting}
                onChange={uploadPhotos}
                className="sr-only"
              />
            </label>

            {draft.images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {draft.images.map((image, index) => (
                  <div
                    key={`${image}-${index}`}
                    className="relative aspect-square overflow-hidden bg-neutral-50"
                  >
                    <img
                      src={image}
                      alt={`Product upload ${index + 1}`}
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          images: current.images.filter(
                            (_, imageIndex) => imageIndex !== index,
                          ),
                        }))
                      }
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-xl shadow"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="submit"
              disabled={isSaving || isUploading || isDeleting}
              className="bg-[#0F4C81] px-8 py-4 text-white transition hover:opacity-80 disabled:cursor-wait disabled:opacity-45"
            >
              {isSaving ? "Saving…" : "Save product"}
            </button>
            {draft.id && (
              <button
                type="button"
                onClick={deleteProduct}
                disabled={isSaving || isUploading || isDeleting}
                className="border border-red-700 px-6 py-4 text-red-700 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-45"
              >
                {isDeleting ? "Deleting…" : "Delete product"}
              </button>
            )}
            <p role="status" className="w-full text-sm">
              {status}
            </p>
          </div>
        </form>

        <aside className="lg:sticky lg:top-[calc(7rem+var(--announcement-h,0px))] lg:self-start">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl">Catalog</h2>
              <p className="mt-1 text-sm opacity-80">
                {products.length} product{products.length === 1 ? "" : "s"}, in the order the shop shows them
              </p>
              <p role="status" className="mt-1 text-sm">
                {orderStatus}
              </p>
            </div>
          </div>

          <div className="mt-5 max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            {products.map((product, index) => {
              const lowStock = product.stock > 0 && product.stock <= 3;

              return (
                <div key={product.id}>
                  <button
                    type="button"
                    onClick={() => editProduct(product)}
                    disabled={isSaving || isUploading || isDeleting || isReordering}
                    className={`grid w-full grid-cols-[72px_1fr] gap-4 border p-3 text-left transition ${
                      draft.id === product.id
                        ? "border-[#0F4C81] bg-[#0F4C81]/5"
                        : "border-[#0F4C81]/20 hover:border-[#0F4C81]/60"
                    }`}
                  >
                    <div className="aspect-square overflow-hidden bg-neutral-50">
                      {product.image && (
                        <img
                          src={product.image}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate">{product.name}</p>
                      <p className="mt-1 flex flex-wrap gap-2 text-sm">
                        {product.salePriceCents != null && (
                          <del className="opacity-80">{product.regularPrice}</del>
                        )}
                        <span>{product.price}</span>
                        {product.salePriceCents != null && <span>On sale</span>}
                      </p>
                      <p className="mt-1 text-xs opacity-80">
                        {placementLabels[product.placement]} · {product.stock} in
                        stock
                      </p>
                      {lowStock && (
                        <p className="mt-2 text-xs uppercase tracking-[0.15em]">
                          Only {product.stock} left
                        </p>
                      )}
                      {product.soldOut && (
                        <p className="mt-2 text-xs uppercase tracking-[0.15em]">
                          Sold out
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex border border-t-0 border-[#0F4C81]/20 text-sm">
                    {[
                      { label: "To top", offset: -index, atEnd: index === 0 },
                      { label: "Up", offset: -1, atEnd: index === 0 },
                      { label: "Down", offset: 1, atEnd: index === products.length - 1 },
                    ].map(({ label, offset, atEnd }) => (
                      <button
                        key={label}
                        type="button"
                        aria-label={`Move ${product.name} ${label.toLowerCase()}`}
                        onClick={() => reorderProduct(product, offset)}
                        disabled={atEnd || isSaving || isUploading || isDeleting || isReordering}
                        className="flex-1 px-3 py-2 transition hover:bg-[#0F4C81]/5 disabled:cursor-default disabled:opacity-40"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AdminSetupPage() {
  return (
    <section className="flex min-h-screen items-center justify-center px-6 py-32 text-center">
      <div className="max-w-xl">
        <p className="text-sm uppercase tracking-[0.25em] opacity-80">
          Solemn Memory
        </p>
        <h1 className="mt-4 text-4xl">Admin setup required</h1>
        <p className="mt-6 text-lg leading-8">
          Add your Firebase web app configuration to your hosting environment,
          then finish the Firebase setup in the project README to activate the
          product manager.
        </p>
        <p className="mt-4 text-sm opacity-80">
          Set VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
          VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, and
          VITE_FIREBASE_APP_ID, then rebuild the site.
        </p>
      </div>
    </section>
  );
}

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("Signing in…");

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setStatus("Signed in.");
    } catch (error) {
      setStatus(signInErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-28">
      <form
        onSubmit={submit}
        className="w-full max-w-sm border border-[#0F4C81]/20 bg-white p-7 sm:p-10"
      >
        <p className="text-center text-3xl">solemn memory.</p>
        <h1 className="mt-10 text-center text-2xl">Admin sign in</h1>

        <label className="mt-8 block">
          <span className="mb-2 block text-sm">Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full border border-[#0F4C81]/70 px-4 py-3 focus:border-[#0F4C81]"
          />
        </label>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm">Password</span>
          <span className="relative block">
            <input
              required
              type={showPassword ? "text" : "password"}
              minLength="6"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border border-[#0F4C81]/70 px-4 py-3 pr-20 focus:border-[#0F4C81]"
              style={{ fontFamily: "Arial, sans-serif" }}
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((current) => !current)}
              className="absolute inset-y-0 right-0 px-4 text-xs underline underline-offset-4"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="mt-7 w-full bg-[#0F4C81] px-6 py-4 text-white transition hover:opacity-80 disabled:cursor-wait disabled:opacity-50"
        >
          {submitting ? "Please wait…" : "Sign in"}
        </button>

        {status && <p role="alert" className="mt-5 text-center text-sm leading-6">{status}</p>}
      </form>
    </div>
  );
}

export default function AdminPage() {
  const [authState, setAuthState] = useState({
    loading: true,
    session: null,
    user: null,
    error: "",
  });

  useEffect(() => {
    let active = true;
    let generation = 0;

    const unsubscribe = onAuthStateChanged(auth, async (session) => {
      const currentGeneration = ++generation;
      if (!active) return;
      if (!session) {
        setAuthState({ loading: false, session: null, user: null, error: "" });
        return;
      }

      setAuthState({ loading: true, session, user: null, error: "" });
      try {
        const user = await verifyAdmin(session);
        if (active && generation === currentGeneration) {
          setAuthState({ loading: false, session, user, error: "" });
        }
      } catch (error) {
        if (active && generation === currentGeneration) {
          setAuthState({
            loading: false,
            session,
            user: null,
            error: errorMessage(error, "Admin access could not be verified."),
          });
        }
      }
    });

    return () => {
      active = false;
      generation += 1;
      unsubscribe();
    };
  }, []);

  async function signOut() {
    try {
      await signOutFirebase(auth);
    } catch (error) {
      setAuthState((current) => ({
        ...current,
        error: errorMessage(error, "Unable to sign out. Try again."),
      }));
    }
  }

  let content;

  if (authState.loading) {
    content = (
      <div className="flex min-h-screen items-center justify-center text-xl">
        Verifying admin access…
      </div>
    );
  } else if (!authState.session) {
    content = <AdminLogin />;
  } else if (authState.error) {
    content = (
      <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl">Admin access unavailable</h1>
        <p className="mt-5 text-lg leading-8">{authState.error}</p>
        <p className="mt-3 text-sm opacity-80">
          Ask the store owner to grant this Firebase account admin access, then
          sign out and sign in again.
        </p>
        <button
          type="button"
          onClick={signOut}
          className="mt-7 border border-[#0F4C81] px-6 py-3"
        >
          Sign out
        </button>
      </div>
    );
  } else {
    content = <AdminDashboard user={authState.user} onSignOut={signOut} />;
  }

  return (
    <section className="min-h-screen bg-[#fdfdfc] text-[#0F4C81]">
      {content}
    </section>
  );
}
