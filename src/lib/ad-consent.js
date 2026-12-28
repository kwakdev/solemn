// The visitor's answer to the cookie banner. Nothing from Meta loads until it
// is "granted"; see meta-pixel.js.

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

// Global Privacy Control and Do Not Track count as a "no" until the visitor
// answers for themselves.
export function browserOptsOut(browser = globalThis.navigator) {
  return browser?.globalPrivacyControl === true || browser?.doNotTrack === "1";
}

// "granted", "denied", or null when the visitor still has to be asked.
export function getAdConsent() {
  return savedChoice() ?? (browserOptsOut() ? "denied" : null);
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
