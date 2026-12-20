import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { isSameOriginRequest, originFailure, safeJsonObject } from "@/lib/requestSecurity";

const PUBLIC_SLUGS = new Set([
  "service-launch-config", "homepage-content", "deals", "trips", "cars", "vehicles", "spare-parts",
  "destinations", "vehicles", "site-branding", "cms-products", "marketplace-content",
  "graphic-design-info", "graphic-design-services", "travel-info", "construction-info", "events-info",
  "car-rental-info", "travel-trips-info", "logistics", "logistics-info", "salon-beauty-info", "tech-repairs-info", "graphic-design-services",
]);
const LEGACY_ALIASES: Record<string, string> = {
  trips: "admin-trips",
  cars: "admin-cars",
  deals: "admin-deals",
  destinations: "admin-destinations",
  "graphic-design-services": "admin-graphic-design",
  logistics: "admin-logistics",
};

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug");
    if (!slug || !/^[a-z0-9-]{1,100}$/.test(slug)) {
      return Response.json({ ok: false, error: "A valid content key is required." }, { status: 400 });
    }
    const isPublic = PUBLIC_SLUGS.has(slug);
    const admin = isPublic ? null : await requireAdmin();
    if (!isPublic && !admin) return Response.json({ ok: false, error: "Authentication required." }, { status: 401 });

    let [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, slug)).limit(1);
    if (!row && LEGACY_ALIASES[slug]) {
      [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, LEGACY_ALIASES[slug])).limit(1);
    }
    if (isPublic && row && !row.isPublished) return Response.json({ ok: false, error: "Content not found." }, { status: 404 });
    return Response.json({ ok: true, data: row?.content ?? null, title: row?.title ?? null, updatedAt: row?.updatedAt ?? null });
  } catch (error) {
    console.error("[ADMIN CMS] GET failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not load content." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  try {
    const raw = await request.text();
    if (raw.length > 1_000_000) return Response.json({ ok: false, error: "Content is too large. Use image storage instead of embedding image files." }, { status: 413 });
    const body = JSON.parse(raw) as { slug?: string; title?: string; data?: unknown; isPublished?: boolean };
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    if (!/^[a-z0-9-]{1,100}$/.test(slug) || body.data === undefined) {
      return Response.json({ ok: false, error: "A valid content key and data are required." }, { status: 400 });
    }
    if (safeJsonObject(body.data) && JSON.stringify(body.data).length > 900_000) {
      return Response.json({ ok: false, error: "Content is too large. Store media in object storage and save its URL." }, { status: 413 });
    }

    await db.insert(cmsContent).values({
      slug,
      title: typeof body.title === "string" ? body.title.slice(0, 160) : slug,
      content: body.data,
      isPublished: body.isPublished !== false,
    }).onConflictDoUpdate({
      target: cmsContent.slug,
      set: {
        title: typeof body.title === "string" ? body.title.slice(0, 160) : slug,
        content: body.data,
        isPublished: body.isPublished !== false,
        updatedAt: new Date(),
      },
    });

    const paths: Record<string, string[]> = {
      "homepage-content": ["/"], "cms-products": ["/", "/marketplace"],
      trips: ["/services/travel-trips", "/destinations"], cars: ["/services/car-rental"],
      vehicles: ["/services/vehicles", "/services/car-rental"], deals: ["/deals", "/"],
      destinations: ["/destinations"], "site-branding": ["/", "/about"],
    };
    for (const path of paths[slug] ?? []) revalidatePath(path);
    return Response.json({ ok: true, slug, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("[ADMIN CMS] Save failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Content could not be saved." }, { status: 503 });
  }
}
