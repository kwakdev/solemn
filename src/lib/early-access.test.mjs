import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCode, hasEarlyAccess, isOpenPath, rememberEarlyAccess } from "./early-access.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}

test("accepts the early-access code, ignoring spaces", async () => {
  assert.equal(await checkCode("20261227"), true);
  assert.equal(await checkCode(" 2026 1227 "), true);
});

test("rejects wrong or empty codes", async () => {
  assert.equal(await checkCode("20261228"), false);
  assert.equal(await checkCode(""), false);
  assert.equal(await checkCode(null), false);
});

test("remembers access in storage", () => {
  const storage = memoryStorage();
  assert.equal(hasEarlyAccess(storage), false);
  rememberEarlyAccess(storage);
  assert.equal(hasEarlyAccess(storage), true);
});

test("an entry saved for an old code no longer counts", () => {
  const storage = memoryStorage();
  storage.setItem("solemn-early-access", "old-hash");
  assert.equal(hasEarlyAccess(storage), false);
});

test("admin and policies stay open", () => {
  assert.equal(isOpenPath("/admin"), true);
  assert.equal(isOpenPath("/policies"), true);
  assert.equal(isOpenPath("/"), false);
  assert.equal(isOpenPath("/shop"), false);
  assert.equal(isOpenPath("/administrator"), false);
  assert.equal(isOpenPath("/cart"), false);
});
