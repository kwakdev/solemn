import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cacheAnnouncement,
  DEFAULT_ANNOUNCEMENT,
  loadCachedAnnouncement,
  MAX_ANNOUNCEMENT_LENGTH,
  MAX_ANNOUNCEMENT_MESSAGES,
  normalizeAnnouncement,
  visibleMessages,
} from "./announcement.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
}

test("a missing announcement falls back to the default shipping messages", () => {
  const result = normalizeAnnouncement(undefined);
  assert.deepEqual(result, { enabled: true, messages: [...DEFAULT_ANNOUNCEMENT.messages] });
  assert.equal(result.messages.length, 2);
});

test("messages are trimmed, single-line, non-empty and within limits", () => {
  const long = "x".repeat(MAX_ANNOUNCEMENT_LENGTH + 20);
  const result = normalizeAnnouncement({ enabled: true, messages: ["  Free\n shipping  ", "", "   ", 42, long] });
  assert.deepEqual(result.messages, ["Free shipping", "x".repeat(MAX_ANNOUNCEMENT_LENGTH)]);
  const many = normalizeAnnouncement({ messages: Array.from({ length: 20 }, (_, i) => `m${i}`) });
  assert.equal(many.messages.length, MAX_ANNOUNCEMENT_MESSAGES);
});

test("the bar hides when switched off or empty", () => {
  assert.deepEqual(visibleMessages(normalizeAnnouncement({ enabled: false, messages: ["Hi"] })), []);
  assert.deepEqual(visibleMessages(normalizeAnnouncement({ enabled: true, messages: [] })), []);
  assert.deepEqual(visibleMessages(normalizeAnnouncement({ messages: ["Hi"] })), ["Hi"]);
});

test("the cache round-trips and ignores bad data", () => {
  const storage = memoryStorage();
  assert.equal(loadCachedAnnouncement(storage), null);
  cacheAnnouncement({ enabled: false, messages: ["Sale"] }, storage);
  assert.deepEqual(loadCachedAnnouncement(storage), { enabled: false, messages: ["Sale"] });
  storage.setItem("solemn-announcement", "{not json");
  assert.equal(loadCachedAnnouncement(storage), null);
});
