// Early-access gate. This is a soft "invite code" screen, not real security:
// the site's files stay public and anyone determined can get past it. Only a
// salted SHA-256 hash of the code is kept here, so the public repo never shows
// the code itself.
//
// To change the code, run:
//   node -e 'console.log(require("crypto").createHash("sha256").update("solemn-early-access:" + process.argv[1]).digest("hex"))' NEWCODE
// and paste the result into EARLY_ACCESS_HASH. Changing it also signs out
// everyone who already entered the old code. Set EARLY_ACCESS_ENABLED to
// false to open the site to everyone.

export const EARLY_ACCESS_ENABLED = true;
export const EARLY_ACCESS_HASH = "569d25b9510e5c6d6f965f9a371be2f337dc188a54f10b9ad95ceed399a6b657";

const SALT = "solemn-early-access:";
const STORAGE_KEY = "solemn-early-access";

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
  if (!EARLY_ACCESS_ENABLED) return true;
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
