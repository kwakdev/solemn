// The order products appear in on the store. Admins set it, and it is saved as
// a list of product ids so that editing a product never moves it.

export const MAX_ORDERED_PRODUCTS = 1000;

export function normalizeProductOrder(value) {
  const ids = Array.isArray(value?.ids) ? value.ids : [];
  return [...new Set(ids.filter((id) => typeof id === "string" && id))];
}

// Products missing from the saved order come first, most recently updated on
// top. With no saved order at all, that is the whole catalog.
export function sortProducts(products, ids) {
  const position = new Map(ids.map((id, index) => [id, index]));
  const place = (product) => position.get(product.id) ?? -1;
  return [...products].sort(
    (a, b) =>
      place(a) - place(b) ||
      (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0),
  );
}

export function moveProduct(ids, id, offset) {
  const from = ids.indexOf(id);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  const next = ids.filter((entry) => entry !== id);
  next.splice(to, 0, id);
  return next;
}

// The order to save after a product is saved: the product keeps the place it
// had in the list on screen, and a new product goes on top. Returns null when
// the saved order already has the product, so nothing needs writing.
export function orderAfterSave(savedIds, shownIds, id) {
  if (savedIds.includes(id)) return null;
  return shownIds.includes(id) ? shownIds : [id, ...shownIds];
}
