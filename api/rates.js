// Exchange rates from CAD (the store currency) for display-only price estimates.
// Source: Frankfurter (central bank reference rates, no API key). Vercel's CDN
// caches the answer for 6 hours so visitors don't each hit the upstream API.
const BASE = "CAD";
const TIMEOUT_MS = 5000;

async function fromV2() {
  const response = await fetch(`https://api.frankfurter.dev/v2/rates?base=${BASE}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`v2 ${response.status}`);
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error("v2 unexpected shape");
  const rates = {};
  for (const entry of list) {
    if (entry?.base === BASE && typeof entry.quote === "string") rates[entry.quote] = entry.rate;
  }
  return { date: list[0]?.date ?? null, rates };
}

async function fromV1() {
  const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=${BASE}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`v1 ${response.status}`);
  const data = await response.json();
  return { date: data?.date ?? null, rates: data?.rates ?? {} };
}

function clean(rates) {
  const result = { [BASE]: 1 };
  for (const [code, rate] of Object.entries(rates)) {
    if (/^[A-Z]{3}$/.test(code) && typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
      result[code] = rate;
    }
  }
  return result;
}

export async function GET() {
  for (const source of [fromV2, fromV1]) {
    try {
      const { date, rates } = await source();
      const cleaned = clean(rates);
      if (Object.keys(cleaned).length > 1) {
        return Response.json(
          { base: BASE, date, rates: cleaned },
          { headers: { "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400" } },
        );
      }
    } catch {
      // Try the next source.
    }
  }
  return Response.json(
    { error: "Exchange rates are unavailable right now." },
    { status: 502, headers: { "Cache-Control": "no-store" } },
  );
}
