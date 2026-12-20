import { rateLimit, getClientIp } from "@/lib/rateLimit";
/**
 * GET /api/fx — live USD → GHS rate.
 *
 * The tech-repairs catalogue is quoted in USD and converted to Cedis for
 * display. Doing the conversion server-side keeps the browser off third-party
 * hosts (the site's CSP only allows self + Paystack + Resend) and lets us
 * cache the response so we don't hit the FX provider on every page view.
 *
 * Falls back to a documented static rate if the provider is unreachable —
 * prices never disappear, they just stop being "live".
 */

export const dynamic = "force-dynamic";

/** Used only if the provider cannot be reached. */
const FALLBACK_RATE = 15.5;
/** Refresh at most every 6 hours. */
const TTL_MS = 6 * 60 * 60 * 1000;

let cache: { rate: number; live: boolean; at: number } = {
  rate: FALLBACK_RATE,
  live: false,
  at: 0,
};

export async function GET(request: Request): Promise<Response> {
  if (await rateLimit(getClientIp(request), "fx-lookup", 60, 60 * 60 * 1000)) return Response.json({ ok: false, error: "Rate limit reached." }, { status: 429 });
  if (cache.at && Date.now() - cache.at < TTL_MS) {
    return Response.json({ rate: cache.rate, live: cache.live, at: cache.at }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
  }

  try {
    // Free, keyless endpoint: { rates: { GHS: ... } }
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      const ghs = data?.rates?.GHS;
      if (typeof ghs === "number" && Number.isFinite(ghs) && ghs > 0) {
        cache = { rate: Math.round(ghs * 100) / 100, live: true, at: Date.now() };
      }
    }
  } catch {
    // Network blocked/timeout — keep the previous (or fallback) rate.
  }

  // If we still have never fetched successfully, mark it as a fallback value.
  if (!cache.at) cache = { ...cache, at: Date.now() };

  return Response.json({ rate: cache.rate, live: cache.live, at: cache.at }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
}
