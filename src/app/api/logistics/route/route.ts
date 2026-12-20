import { NextRequest } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import {
  estimateRoute,
  placeCoords,
  formatDriveTime,
  transitDaysFor,
  type RouteEstimate,
} from "@/lib/logistics/geo";

export const dynamic = "force-dynamic";

/**
 * GET /api/logistics/route?from=Greater+Accra&to=Ashanti
 *
 * Returns the road distance + drive time between two Ghanaian regional
 * capitals using the OSRM routing engine (real roads, no API key required).
 *
 * Why server-side: the browser CSP only allows connect-src to self + Paystack
 * + Resend, so the client cannot call a routing service directly. Fetching
 * here also lets us cache.
 *
 * Falls back to the geometric estimate (haversine × road factor) whenever
 * OSRM is unreachable — and says so in the response (`source: "estimate"`),
 * so a fallback is never presented as a live route.
 */

const TTL_MS = 60 * 60 * 1000; // 1 hour — roads don't change minute to minute
const cache = new Map<string, { data: RouteEstimate; at: number }>();

export async function GET(req: NextRequest) {
  if (await rateLimit(getClientIp(req), "logistics-route", 30, 60 * 60 * 1000)) return Response.json({ ok: false, error: "Route estimate limit reached." }, { status: 429 });
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  // Accepts a region, a regional capital, or any town in our Ghana dataset.
  const fromCoords = placeCoords(from);
  const toCoords = placeCoords(to);

  if (!fromCoords || !toCoords) {
    return Response.json(
      {
        ok: false,
        error: "We don't cover that location yet — pick a region or one of its towns.",
      },
      { status: 400 },
    );
  }

  const fallback = estimateRoute(from, to);
  if (!fallback) {
    return Response.json({ ok: false, error: "Could not estimate that route." }, { status: 400 });
  }

  if (from === to) {
    return Response.json({ ok: true, data: fallback });
  }

  const key = `${from}→${to}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) {
    return Response.json({ ok: true, data: cached.data });
  }

  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${fromCoords.lng},${fromCoords.lat};${toCoords.lng},${toCoords.lat}` +
      `?overview=false&steps=false`;

    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "founders-footsteps-logistics/1.0" },
    });

    if (res.ok) {
      const json = (await res.json()) as {
        code?: string;
        routes?: { distance: number; duration: number }[];
      };
      const r = json.routes?.[0];
      if (r && Number.isFinite(r.distance) && r.distance > 0) {
        const roadKm = Math.round(r.distance / 1000);
        const driveHours = Math.round((r.duration / 3600) * 10) / 10;
        const data: RouteEstimate = {
          ...fallback,
          roadKm,
          driveHours,
          transitDays: transitDaysFor(roadKm),
          driveLabel: formatDriveTime(r.duration / 3600),
          source: "osrm",
        };
        cache.set(key, { data, at: Date.now() });
        return Response.json({ ok: true, data });
      }
    }
  } catch {
    // Routing engine unreachable — fall through to the labelled estimate.
  }

  return Response.json({ ok: true, data: fallback });
}
