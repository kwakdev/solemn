// Early-access gate. This is a soft "invite code" screen, not real security:
// the site's files stay public and anyone determined can get past it. Only a
// salted SHA-256 hash of the code is kept here, so the public repo never shows
// the code itself.
//
// To change the code, run:
//   node -e 'console.log(require("crypto").createHash("sha256").update("solemn-early-access:" + process.argv[1]).digest("hex"))' NEWCODE
// and paste the result into EARLY_ACCESS_HASH. Changing it also signs out
// everyone who already entered the old code.
//
// The admin turns the wall on and off; the choice is stored in Firestore at
// siteSettings/earlyAccess. With nothing stored, the wall is on.

export const EARLY_ACCESS_HASH = "85be282544602b788611b3cb025c413b8f3fb0b5a2687c671d5df1723688532c";

const SALT = "solemn-early-access:";
const STORAGE_KEY = "solemn-early-access";
const WALL_CACHE_KEY = "solemn-early-access-wall";

export const EARLY_ACCESS_EVENT = "solemn-early-access-updated";

// Pages that stay open without the code: the admin has its own sign-in, and
// the policies must stay reachable (Shopify checkout and the law link to them).
const OPEN_PATHS = ["/admin", "/policies"];

export function isOpenPath(pathname) {
  return OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function normalizeCode(code) {
  return String(code ?? "").replace(/\s+/g, "");
}

export async function hashCode(code, subtle = globalThis.crypto?.subtle) {
  const bytes = new TextEncoder().encode(SALT + normalizeCode(code));
  const digest = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function checkCode(code, expectedHash = EARLY_ACCESS_HASH) {
  if (!normalizeCode(code)) return false;
  return (await hashCode(code)) === expectedHash;
}

export function hasEarlyAccess(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(STORAGE_KEY) === EARLY_ACCESS_HASH;
  } catch {
    return false;
  }
}

export function rememberEarlyAccess(storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, EARLY_ACCESS_HASH);
  } catch {
    // Private browsing can block storage; access then lasts for this visit only.
  }
}

// Only an explicit "off" opens the store; anything else keeps the wall up.
export function normalizeEarlyAccess(data) {
  return { enabled: data?.enabled !== false };
}

// The last wall setting this browser saw, so returning visitors get the right
// screen at once. Null when it has never been seen.
export function loadCachedWall(storage = globalThis.localStorage) {
  try {
    const value = storage?.getItem(WALL_CACHE_KEY);
    return value === "on" || value === "off" ? value : null;
  } catch {
    return null;
  }
}

export function cacheWall(wall, storage = globalThis.localStorage) {
  try {
    storage?.setItem(WALL_CACHE_KEY, wall);
  } catch {
    // Without storage the setting is simply read again next time.
  }
}
