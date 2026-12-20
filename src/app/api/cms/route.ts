import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const PUBLIC_SLUGS = new Set([
  "faq", "press", "returns", "privacy", "terms", "help", "careers", "deals", "destinations",
  "trips", "cars", "vehicles", "spare-parts", "site-branding", "homepage-content",
  "construction-info", "events-info", "car-rental-info", "travel-info", "travel-trips-info",
  "logistics", "logistics-info", "salon-beauty-info", "tech-repairs-info", "graphic-design-info", "graphic-design-services",
]);
const ALIASES: Record<string, string> = {
  trips: "admin-trips", cars: "admin-cars", deals: "admin-deals",
  destinations: "admin-destinations", "graphic-design-services": "admin-graphic-design", logistics: "admin-logistics",
};

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    if (slug) {
      if (!/^[a-z0-9-]{1,100}$/.test(slug)) return Response.json({ ok: false, error: "Invalid content key." }, { status: 400 });
      const publicRead = PUBLIC_SLUGS.has(slug);
      if (!publicRead && !(await requireAdmin())) return Response.json({ ok: false, error: "Authentication required." }, { status: 401 });
      let [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, slug)).limit(1);
      if (!row && ALIASES[slug]) [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, ALIASES[slug])).limit(1);
      if (publicRead && row && !row.isPublished) return Response.json({ ok: false, error: "Content not found." }, { status: 404 });
      return Response.json({ ok: true, data: row ?? null });
    }
    if (!(await requireAdmin())) return Response.json({ ok: false, error: "Authentication required." }, { status: 401 });
    const rows = await db.select().from(cmsContent);
    return Response.json({ ok: true, data: rows });
  } catch (error) {
    console.error("[CMS] Read failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not load content." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    const raw = await req.text();
    if (raw.length > 1_000_000) return Response.json({ ok: false, error: "Content is too large. Store images in object storage." }, { status: 413 });
    const body = JSON.parse(raw) as { slug?: string; title?: string; content?: unknown; isPublished?: boolean };
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    if (!/^[a-z0-9-]{1,100}$/.test(slug) || !body.title || body.content === undefined) {
      return Response.json({ ok: false, error: "A valid content key, title and content are required." }, { status: 400 });
    }
    await db.insert(cmsContent).values({
      slug, title: String(body.title).slice(0, 160), content: body.content, isPublished: body.isPublished !== false,
    }).onConflictDoUpdate({
      target: cmsContent.slug,
      set: { title: String(body.title).slice(0, 160), content: body.content, isPublished: body.isPublished !== false, updatedAt: new Date() },
    });
    if (slug === "homepage-content") revalidatePath("/");
    if (slug === "faq") revalidatePath("/faq");
    if (slug === "trips") revalidatePath("/services/travel-trips");
    if (slug === "cars") revalidatePath("/services/car-rental");
    return Response.json({ ok: true, slug });
  } catch (error) {
    console.error("[CMS] Save failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Content could not be saved." }, { status: 503 });
  }
}
