// Email and text message (SMS) signup, shared by the footer form and the
// /api/subscribe function that records the consent on the customer in Shopify.
//
// The consent wording below is what the visitor agrees to. If you change it,
// bump CONSENT_VERSION so the note on each Shopify customer shows which wording
// they saw (Canada's anti-spam law expects you to be able to prove consent).

export const CONSENT_VERSION = "2026-12-15";

export const EMAIL_CONSENT_TEXT =
  "Email me about new drops and offers from Solemn Memory. " +
  "Unsubscribe at any time with the link in any email.";

export const SMS_CONSENT_TEXT =
  "Text me about new drops and offers from Solemn Memory at this number. " +
  "Message frequency varies. Texts may be sent using automated technology. " +
  "Consent is not a condition of purchase. Message and data rates may apply. " +
  "Reply STOP to unsubscribe at any time.";

export const SIGNUP_SOURCE = "website footer form";
export const SIGNUP_TAG = "website signup";

const EMAIL = /^[^\s@"'\\]+@[^\s@"'\\]+\.[^\s@"'\\]{2,}$/;

export function normalizeEmail(input) {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return null;
  return email;
}

// Only Canadian and US mobile numbers: Shopify Messaging sends North American
// texts from a toll-free number, and the wording is set up for those countries.
const NANP_NUMBER = /^[2-9]\d{2}[2-9]\d{6}$/;

/**
 * Turns what a visitor typed into an E.164 number such as "+14165551234",
 * or returns null if it isn't a valid Canadian or US number.
 */
export function normalizePhone(input) {
  if (typeof input !== "string" || input.length > 40) return null;
  const trimmed = input.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  else if (trimmed.startsWith("+")) return null;
  if (!NANP_NUMBER.test(digits)) return null;
  return `+1${digits}`;
}

/**
 * Checks a signup. Each channel needs both its box ticked and a valid
 * address. Returns { email, phone } (either may be null) when it can be
 * sent on, or { error } with a message that is safe to show the visitor.
 */
export function validateSignup(body) {
  if (!body || typeof body !== "object") {
    return { error: "Something went wrong. Please try again." };
  }
  const emailConsent = body.emailConsent === true;
  const smsConsent = body.smsConsent === true;
  const emailTyped = typeof body.email === "string" && body.email.trim() !== "";
  const phoneTyped = typeof body.phone === "string" && body.phone.trim() !== "";

  if (!emailConsent && !smsConsent) {
    return {
      error: emailTyped || phoneTyped
        ? "Please tick a box to agree to emails or texts."
        : "Enter your email or mobile number and tick a box to sign up.",
    };
  }

  let email = null;
  if (emailConsent) {
    email = normalizeEmail(body.email);
    if (!email) return { error: "Please enter a valid email address." };
  } else if (emailTyped) {
    return { error: "Please tick the email box, or clear the email field." };
  }

  let phone = null;
  if (smsConsent) {
    phone = normalizePhone(body.phone);
    if (!phone) return { error: "Please enter a valid Canadian or US mobile number." };
  } else if (phoneTyped) {
    return { error: "Please tick the text message box, or clear the phone field." };
  }

  return { email, phone };
}

/** Consent for Shopify's customer marketing fields. */
export function marketingConsent(now = new Date()) {
  return {
    marketingState: "SUBSCRIBED",
    marketingOptInLevel: "SINGLE_OPT_IN",
    consentUpdatedAt: now.toISOString(),
  };
}

/** Plain-language consent record kept in the Shopify customer note. */
export function consentNote({ email, phone, now = new Date() }) {
  const channels = [email && "email", phone && "SMS"].filter(Boolean).join(" and ");
  return `Agreed to ${channels} marketing on the ${SIGNUP_SOURCE} at ${now.toISOString()} (consent wording version ${CONSENT_VERSION}).`;
}
