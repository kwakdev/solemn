// Text message (SMS) signup, shared by the footer form and the /api/subscribe
// function that sends the number to Omnisend.
//
// The consent wording below is what the visitor agrees to. If you change it,
// bump SMS_CONSENT_VERSION so the record stored in Omnisend shows which wording
// each subscriber saw (Canada's anti-spam law expects you to be able to prove
// consent).

export const SMS_CONSENT_VERSION = "2026-12-15";

export const SMS_CONSENT_TEXT =
  "Yes, text me about new drops and offers from Solemn Memory at this number. " +
  "Message frequency varies. Texts may be sent using automated technology. " +
  "Consent is not a condition of purchase. Message and data rates may apply. " +
  "Reply STOP to unsubscribe at any time or HELP for help.";

export const SMS_SIGNUP_SOURCE = "Solemn website footer form";

// Only Canadian and US mobile numbers for now: the consent wording and the
// STOP/HELP keywords are set up for those two countries.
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
 * Checks a signup request body. Returns { phone } when it can be sent on, or
 * { error } with a message that is safe to show the visitor.
 */
export function validateSignup(body) {
  if (!body || typeof body !== "object") {
    return { error: "Something went wrong. Please try again." };
  }
  if (body.consent !== true) {
    return { error: "Please tick the box to agree to receive texts." };
  }
  const phone = normalizePhone(body.phone);
  if (!phone) {
    return { error: "Please enter a valid Canadian or US mobile number." };
  }
  return { phone };
}

/**
 * Builds the Omnisend contact for a new SMS subscriber, with a record of how
 * and when they gave consent.
 */
export function buildOmnisendContact({ phone, now = new Date(), ip, userAgent }) {
  const timestamp = now.toISOString();
  const consent = { source: SMS_SIGNUP_SOURCE, createdAt: timestamp };
  if (ip) consent.ip = ip;
  if (userAgent) consent.userAgent = userAgent.slice(0, 500);

  return {
    identifiers: [
      {
        type: "phone",
        id: phone,
        channels: { sms: { status: "subscribed", statusDate: timestamp } },
        consent,
      },
    ],
    tags: ["source: website", "sms signup"],
    customProperties: {
      smsConsentVersion: SMS_CONSENT_VERSION,
      smsConsentText: SMS_CONSENT_TEXT,
    },
  };
}
