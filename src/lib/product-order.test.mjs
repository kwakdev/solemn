import assert from "node:assert/strict";
import test from "node:test";
import { moveProduct, normalizeProductOrder, orderAfterSave, sortProducts } from "./product-order.js";

const products = [
  { id: "a", updatedAt: "2026-12-01T00:00:00Z" },
  { id: "b", updatedAt: "2026-12-03T00:00:00Z" },
  { id: "c", updatedAt: "2026-12-02T00:00:00Z" },
];
const sortedIds = (order) => sortProducts(products, order).map((product) => product.id);

test("without a saved order, the most recently updated product comes first", () => {
  assert.deepEqual(sortedIds([]), ["b", "c", "a"]);
});

test("a saved order wins over update times, and unlisted products go on top", () => {
  assert.deepEqual(sortedIds(["a", "c", "b"]), ["a", "c", "b"]);
  assert.deepEqual(sortedIds(["a", "deleted", "c"]), ["b", "a", "c"]);
});

test("products move one place at a time or to the top, and stay inside the list", () => {
  assert.deepEqual(moveProduct(["a", "b", "c"], "c", -1), ["a", "c", "b"]);
  assert.deepEqual(moveProduct(["a", "b", "c"], "a", 1), ["b", "a", "c"]);
  assert.deepEqual(moveProduct(["a", "b", "c"], "c", -2), ["c", "a", "b"]);
  assert.deepEqual(moveProduct(["a", "b"], "a", -1), ["a", "b"]);
  assert.deepEqual(moveProduct(["a", "b"], "b", 1), ["a", "b"]);
});

test("saving a product keeps its place, and a new product goes on top", () => {
  assert.deepEqual(orderAfterSave([], ["b", "c", "a"], "a"), ["b", "c", "a"]);
  assert.deepEqual(orderAfterSave(["a", "b"], ["a", "b"], "new"), ["new", "a", "b"]);
  assert.equal(orderAfterSave(["a", "b"], ["a", "b"], "b"), null);
});

test("a missing or malformed saved order is ignored", () => {
  assert.deepEqual(normalizeProductOrder(undefined), []);
  assert.deepEqual(normalizeProductOrder({ ids: "a" }), []);
  assert.deepEqual(normalizeProductOrder({ ids: ["a", 1, "", "a", "b"] }), ["a", "b"]);
});
