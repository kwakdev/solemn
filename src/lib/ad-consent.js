// Whether this visitor allows advertising cookies. They are on unless the
// visitor turned them off on /policies#cookies or their browser opts out;
// meta-pixel.js loads nothing from Meta while they are off.

const STORAGE_KEY = "solemn-ad-consent";
const listeners = new Set();
// Holds the answer for this visit when the browser blocks storage.
let sessionChoice = null;

function isChoice(value) {
  return value === "granted" || value === "denied";
}

function savedChoice() {
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (isChoice(value)) return value;
  } catch {
    // Fall through to this visit's answer.
  }
  return sessionChoice;
}

// Global Privacy Control and Do Not Track turn them off, unless the visitor
// has chosen for themselves.
export function browserOptsOut(browser = globalThis.navigator) {
  return browser?.globalPrivacyControl === true || browser?.doNotTrack === "1";
}

// "granted" or "denied".
export function getAdConsent() {
  return savedChoice() ?? (browserOptsOut() ? "denied" : "granted");
}

export function setAdConsent(choice) {
  if (!isChoice(choice)) return;
  sessionChoice = choice;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, choice);
  } catch {
    // The answer then lasts for this visit only.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToAdConsent(listener) {
  listeners.add(listener);
  // Another tab can change the answer too.
  globalThis.addEventListener?.("storage", listener);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener?.("storage", listener);
  };
}
