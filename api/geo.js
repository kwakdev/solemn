// Returns the visitor's country from Vercel's IP geolocation header so the
// storefront can preselect a currency. Nothing is logged or stored.
export function GET(request) {
  const raw = (request.headers.get("x-vercel-ip-country") || "").toUpperCase();
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  return Response.json(
    { country },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
