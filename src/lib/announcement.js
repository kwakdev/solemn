// The scrolling announcement bar under the header. The admin edits it and it
// is stored in Firestore at siteSettings/announcement next to the catalog.

export const MAX_ANNOUNCEMENT_MESSAGES = 10;
export const MAX_ANNOUNCEMENT_LENGTH = 140;

export const DEFAULT_ANNOUNCEMENT = Object.freeze({
  enabled: true,
  messages: Object.freeze([
    "Free shipping on Canadian orders",
    "Free shipping and duties on US orders over $200",
  ]),
});

const CACHE_KEY = "solemn-announcement";

// Clean up whatever was stored (or typed): trimmed, non-empty, single-line
// messages within the limits. Anything unreadable falls back to the defaults.
export function normalizeAnnouncement(data) {
  if (!data || typeof data !== "object") return { ...DEFAULT_ANNOUNCEMENT, messages: [...DEFAULT_ANNOUNCEMENT.messages] };
  const messages = (Array.isArray(data.messages) ? data.messages : [])
    .filter((message) => typeof message === "string")
    .map((message) => message.replace(/\s+/g, " ").trim().slice(0, MAX_ANNOUNCEMENT_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_ANNOUNCEMENT_MESSAGES);
  return { enabled: data.enabled !== false, messages };
}

// The bar shows only when it is switched on and has something to say.
export function visibleMessages(announcement) {
  return announcement?.enabled ? announcement.messages : [];
}

// The last announcement seen is kept so a returning visitor's bar appears
// right away, without a jump when Firestore answers.
export function loadCachedAnnouncement(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(CACHE_KEY);
    return raw ? normalizeAnnouncement(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function cacheAnnouncement(announcement, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CACHE_KEY, JSON.stringify(normalizeAnnouncement(announcement)));
  } catch {
    // Private browsing or a full storage: the bar still works without the cache.
  }
}
