import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const SLUG = "site-settings";
const DEFAULTS = { freeDeliveryThreshold: 500, freeDeliveryEnabled: true };

// Only explicitly public settings are returned. Internal CMS configuration is
// never exposed through this convenience endpoint.
export async function GET() {
  try {
    const [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const saved = (row?.content as Record<string, unknown>) ?? {};
    return NextResponse.json({
      freeDeliveryThreshold: typeof saved.freeDeliveryThreshold === "number" && Number.isFinite(saved.freeDeliveryThreshold) && saved.freeDeliveryThreshold >= 0 ? saved.freeDeliveryThreshold : DEFAULTS.freeDeliveryThreshold,
      freeDeliveryEnabled: typeof saved.freeDeliveryEnabled === "boolean" ? saved.freeDeliveryEnabled : DEFAULTS.freeDeliveryEnabled,
    }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json(DEFAULTS, { headers: { "Cache-Control": "no-store" } });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json() as { freeDeliveryThreshold?: unknown; freeDeliveryEnabled?: unknown };
    const patch: Record<string, unknown> = {};
    if (body.freeDeliveryThreshold !== undefined) {
      const threshold = Number(body.freeDeliveryThreshold);
      if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1_000_000) return NextResponse.json({ error: "Free delivery threshold is invalid." }, { status: 400 });
      patch.freeDeliveryThreshold = threshold;
    }
    if (body.freeDeliveryEnabled !== undefined) {
      if (typeof body.freeDeliveryEnabled !== "boolean") return NextResponse.json({ error: "Free delivery setting is invalid." }, { status: 400 });
      patch.freeDeliveryEnabled = body.freeDeliveryEnabled;
    }
    const [existing] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const current = (existing?.content as Record<string, unknown>) ?? {};
    const merged = { ...current, ...patch };
    if (existing) await db.update(cmsContent).set({ content: merged, updatedAt: new Date() }).where(eq(cmsContent.slug, SLUG));
    else await db.insert(cmsContent).values({ slug: SLUG, title: "Site Settings", content: merged, isPublished: false });
    return NextResponse.json({ success: true, settings: { freeDeliveryThreshold: merged.freeDeliveryThreshold, freeDeliveryEnabled: merged.freeDeliveryEnabled } });
  } catch (error) {
    console.error("[SETTINGS] Update error:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Failed to update settings" }, { status: 503 });
  }
}
