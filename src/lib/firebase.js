import { getApp, getApps, initializeApp } from "firebase/app";
import { collection, connectFirestoreEmulator, doc, getDocFromServer, getDocsFromServer, getFirestore } from "firebase/firestore";
import { normalizeAnnouncement } from "./announcement.js";
import { normalizeEarlyAccess } from "./early-access.js";
import { databaseRowToProduct } from "./product-model.js";
import { normalizeProductOrder, sortProducts } from "./product-order.js";
import { firebaseConfig, isFirebaseConfigured, useFirebaseEmulators } from "./firebase-config.js";

// Storefront side of Firebase: the app and Firestore reads. Admin-only
// features (Auth, Storage, writes) live in firebase-admin-client.js so
// shoppers never download them.
export { isFirebaseConfigured };
export const app = isFirebaseConfigured ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;
export const database = app ? getFirestore(app) : null;

// Development-only opt-in. A production build never contacts the emulators.
// The flag stops a hot reload from connecting the same instance twice.
if (database && useFirebaseEmulators && !globalThis.__solemnFirestoreEmulator) {
  connectFirestoreEmulator(database, "127.0.0.1", 8080);
  globalThis.__solemnFirestoreEmulator = true;
}

export async function loadFirebaseProducts() {
  if (!database) return null;
  // Sort locally so older imported documents without updated_at still appear.
  // Checkout also uses this loader: never accept an offline cached catalog as
  // confirmation of the current variant mapping, availability or price.
  // The order is only presentation, so failing to read it must not take the
  // catalog or checkout down.
  const [snapshot, order] = await Promise.all([
    getDocsFromServer(collection(database, "products")),
    loadFirebaseProductOrder().catch(() => []),
  ]);
  return sortProducts(snapshot.docs.map((entry) => databaseRowToProduct({ ...entry.data(), id: entry.id })), order);
}

// Product ids in the order the admin set. A missing document means no order.
export async function loadFirebaseProductOrder() {
  if (!database) return [];
  const snapshot = await getDocFromServer(doc(database, "siteSettings", "productOrder"));
  return normalizeProductOrder(snapshot.exists() ? snapshot.data() : undefined);
}

// The announcement bar's settings. A missing document means the defaults.
export async function loadFirebaseAnnouncement() {
  if (!database) return null;
  const snapshot = await getDocFromServer(doc(database, "siteSettings", "announcement"));
  return normalizeAnnouncement(snapshot.exists() ? snapshot.data() : undefined);
}

// Whether the early-access code screen is on. A missing document means it is.
export async function loadFirebaseEarlyAccess() {
  if (!database) return null;
  const snapshot = await getDocFromServer(doc(database, "siteSettings", "earlyAccess"));
  return normalizeEarlyAccess(snapshot.exists() ? snapshot.data() : undefined);
}
