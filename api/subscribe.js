import { buildOmnisendContact, validateSignup } from "../src/lib/sms-signup.js";

// Adds a text message (SMS) subscriber to Omnisend.
//
// Needs the OMNISEND_API_KEY environment variable in Vercel (Omnisend: Store
// settings > API keys, with permission to write contacts). The key stays on
// the server: the browser only ever talks to this function, so the site's
// Content-Security-Policy needs no Omnisend domains.

const OMNISEND_CONTACTS_URL = "https://api.omnisend.com/api/contacts";
const OMNISEND_API_VERSION = process.env.OMNISEND_API_VERSION || "2026-03-15";
const MAX_BODY_BYTES = 2_000;

const noStore = { "Cache-Control": "private, no-store" };

function reply(status, body) {
  return Response.json(body, { status, headers: noStore });
}

function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || request.headers.get("x-real-ip") || "";
  return /^[\d.:a-fA-F]{2,45}$/.test(ip) ? ip : undefined;
}

export async function POST(request) {
  const apiKey = process.env.OMNISEND_API_KEY;
  if (!apiKey) {
    return reply(503, { error: "Text signups aren't open yet. Please check back soon." });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "Request too large." });

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "Something went wrong. Please try again." });
  }

  // Hidden field that people never see or fill in; bots often do.
  if (body?.website) return reply(200, { ok: true });

  const { phone, error } = validateSignup(body);
  if (error) return reply(400, { error });

  const contact = buildOmnisendContact({
    phone,
    ip: clientIp(request),
    userAgent: request.headers.get("user-agent") || undefined,
  });

  try {
    const response = await fetch(OMNISEND_CONTACTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Omnisend-API-Key ${apiKey}`,
        "Omnisend-Version": OMNISEND_API_VERSION,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(contact),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      console.error(`Omnisend contact create failed: ${response.status} ${detail}`);
      return reply(502, { error: "We couldn't sign you up right now. Please try again later." });
    }
  } catch (err) {
    console.error(`Omnisend request failed: ${err?.name || "Error"}`);
    return reply(502, { error: "We couldn't sign you up right now. Please try again later." });
  }

  return reply(200, { ok: true });
}
