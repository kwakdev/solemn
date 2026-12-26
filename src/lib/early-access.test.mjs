import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cacheWall,
  checkCode,
  EARLY_ACCESS_HASH,
  hashCode,
  hasEarlyAccess,
  isOpenPath,
  loadCachedWall,
  normalizeEarlyAccess,
  rememberEarlyAccess,
} from "./early-access.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}

// The real code never appears here: the repo is public.
test("accepts a code whose hash matches, ignoring spaces", async () => {
  const expected = await hashCode("1234");
  assert.equal(await checkCode("1234", expected), true);
  assert.equal(await checkCode(" 12 34 ", expected), true);
});

test("rejects wrong or empty codes", async () => {
  const expected = await hashCode("1234");
  assert.equal(await checkCode("1235", expected), false);
  assert.equal(await checkCode("", expected), false);
  assert.equal(await checkCode(null, expected), false);
  assert.equal(await checkCode("20261227"), false, "the old code no longer works");
});

test("the stored code hash is a SHA-256 hex digest", () => {
  assert.match(EARLY_ACCESS_HASH, /^[0-9a-f]{64}$/);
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

test("only an explicit off takes the wall down", () => {
  assert.deepEqual(normalizeEarlyAccess({ enabled: false }), { enabled: false });
  for (const data of [undefined, null, {}, { enabled: "false" }, { enabled: true }]) {
    assert.deepEqual(normalizeEarlyAccess(data), { enabled: true });
  }
});

test("remembers the last wall setting and ignores junk", () => {
  const storage = memoryStorage();
  assert.equal(loadCachedWall(storage), null);
  cacheWall("off", storage);
  assert.equal(loadCachedWall(storage), "off");
  cacheWall("on", storage);
  assert.equal(loadCachedWall(storage), "on");
  storage.setItem("solemn-early-access-wall", "maybe");
  assert.equal(loadCachedWall(storage), null);
});
