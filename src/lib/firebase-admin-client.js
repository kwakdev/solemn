import { connectAuthEmulator, getAuth, getIdTokenResult } from "firebase/auth";
import { collection, doc, getDocsFromServer, limit, query, runTransaction, serverTimestamp, setDoc, where } from "firebase/firestore";
import { connectStorageEmulator, getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { app, database } from "./firebase.js";
import { useFirebaseEmulators } from "./firebase-config.js";
import { databaseRowToProduct, productToDatabaseRow } from "./product-model.js";
import { normalizeAnnouncement } from "./announcement.js";
import { MAX_ORDERED_PRODUCTS } from "./product-order.js";

export { loadFirebaseAnnouncement, loadFirebaseEarlyAccess, loadFirebaseProductOrder, loadFirebaseProducts } from "./firebase.js";
export { validateProductPricing } from "./product-model.js";

export const auth = app ? getAuth(app) : null;
const storage = app ? getStorage(app) : null;

// Development-only opt-in. A production build never contacts the emulators.
if (app && useFirebaseEmulators && !auth.emulatorConfig) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}

function requireFirebase() {
  if (!app) throw new Error("Firebase is not configured.");
}

export async function verifyAdmin(user = auth?.currentUser) {
  requireFirebase();
  if (!user) throw new Error("Sign in to continue.");
  const token = await getIdTokenResult(user, true);
  if (token.claims.admin !== true) throw new Error("This account does not have admin access.");
  return { id: user.uid, email: user.email ?? "", name: user.displayName || user.email || "Admin" };
}

export async function saveFirebaseProduct(product) {
  requireFirebase();
  const row = productToDatabaseRow(product);
  const productRef = product.id ? doc(database, "products", String(product.id)) : doc(collection(database, "products"));
  const slugRef = doc(database, "productSlugs", row.slug);
  // Catch legacy documents imported without a slug reservation. New writes also
  // reserve the slug transactionally, so concurrent creates cannot collide.
  const duplicates = await getDocsFromServer(query(collection(database, "products"), where("slug", "==", row.slug), limit(2)));
  if (duplicates.docs.some((entry) => entry.id !== productRef.id)) throw new Error("That product URL is already in use.");
  await runTransaction(database, async (transaction) => {
    const existing = await transaction.get(productRef);
    const reservation = await transaction.get(slugRef);
    if (product.id && !existing.exists()) throw new Error("This product was removed. Refresh before saving.");
    if (reservation.exists() && reservation.data().productId !== productRef.id) throw new Error("That product URL is already in use.");
    const previousSlug = existing.data()?.slug;
    const previousSlugRef = previousSlug && previousSlug !== row.slug ? doc(database, "productSlugs", previousSlug) : null;
    const previousReservation = previousSlugRef ? await transaction.get(previousSlugRef) : null;
    transaction.set(productRef, {
      ...row,
      created_at: existing.data()?.created_at ?? serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    transaction.set(slugRef, { productId: productRef.id });
    if (previousReservation?.data()?.productId === productRef.id) transaction.delete(previousSlugRef);
  });
  return databaseRowToProduct({ ...row, id: productRef.id, updated_at: new Date().toISOString() });
}

export async function deleteFirebaseProduct(productId) {
  requireFirebase();
  if (!productId) throw new Error("Choose a saved product to delete.");
  const productRef = doc(database, "products", String(productId));
  await runTransaction(database, async (transaction) => {
    const product = await transaction.get(productRef);
    if (!product.exists()) throw new Error("Product could not be deleted. It may already have been removed. Refresh and try again.");
    const slugRef = doc(database, "productSlugs", product.data().slug);
    const reservation = await transaction.get(slugRef);
    transaction.delete(productRef);
    if (reservation.data()?.productId === productRef.id) transaction.delete(slugRef);
  });
}

export async function uploadFirebaseProductImage(file, userId) {
  requireFirebase();
  if (!auth.currentUser || auth.currentUser.uid !== userId) throw new Error("Sign in to upload photos.");
  const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
  const extension = extensions[file.type];
  if (!extension) throw new Error("Choose a JPEG, PNG, WebP, or GIF image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Each product photo must be 10 MB or smaller.");
  const imageRef = ref(storage, `product-images/${userId}/${crypto.randomUUID()}.${extension}`);
  await uploadBytes(imageRef, file, { cacheControl: "public,max-age=31536000", contentType: file.type });
  return getDownloadURL(imageRef);
}

export async function saveFirebaseAnnouncement(announcement) {
  requireFirebase();
  const { enabled, messages } = normalizeAnnouncement(announcement);
  await setDoc(doc(database, "siteSettings", "announcement"), { enabled, messages, updated_at: serverTimestamp() });
  return { enabled, messages };
}

export async function saveFirebaseProductOrder(ids) {
  requireFirebase();
  await setDoc(doc(database, "siteSettings", "productOrder"), {
    ids: ids.slice(0, MAX_ORDERED_PRODUCTS),
    updated_at: serverTimestamp(),
  });
}

export async function saveFirebaseEarlyAccess(enabled) {
  requireFirebase();
  await setDoc(doc(database, "siteSettings", "earlyAccess"), { enabled, updated_at: serverTimestamp() });
  return { enabled };
}
