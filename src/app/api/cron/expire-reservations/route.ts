import { timingSafeEqual } from "node:crypto";
import { expireStaleMarketplaceReservations } from "@/lib/marketplaceOrders";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization") || "";
  if (!secret || !supplied.startsWith("Bearer ")) return false;
  const a = Buffer.from(supplied.slice(7));
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    const expired = await expireStaleMarketplaceReservations(200);
    return Response.json({ ok: true, expired });
  } catch (error) {
    console.error("[CRON] Reservation expiry failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Reservation expiry failed." }, { status: 503 });
  }
}
