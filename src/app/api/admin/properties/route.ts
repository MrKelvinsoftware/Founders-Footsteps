import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { NextRequest } from "next/server";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const SLUG = "admin-properties";
const PROPERTY_TYPES = new Set(["apartment", "house", "commercial", "land", "office", "warehouse"]);
const STATUSES = new Set(["available", "rented", "sold", "under_offer"]);

export type Property = {
  id: string; title: string; type: "rent" | "sale";
  propertyType: "apartment" | "house" | "commercial" | "land" | "office" | "warehouse";
  price: number; pricePeriod?: "monthly" | "yearly" | "total"; location: string; address?: string;
  bedrooms?: number; bathrooms?: number; size?: number; floors?: number; parking?: number;
  images: string[]; features: string[]; description: string; status: "available" | "rented" | "sold" | "under_offer";
  isNew?: boolean; isFeatured?: boolean; agent?: string; agentPhone?: string; createdAt: string; updatedAt: string;
};
type Store = { properties: Property[] };

export async function GET(request: NextRequest) {
  const adminView = request.nextUrl.searchParams.get("admin") === "1";
  if (adminView && !(await requireAdmin())) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    const [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const store = (row?.content as Store) ?? { properties: [] };
    // Only available listings are public. Private address and agent contact
    // fields remain inside the admin CMS.
    const properties = adminView
      ? (store.properties ?? [])
      : (store.properties ?? []).filter((property) => property.status === "available").map((property) => ({
          ...property, address: undefined, agent: undefined, agentPhone: undefined,
        }));
    return Response.json({ ok: true, data: properties }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=120" } });
  } catch {
    return Response.json({ ok: false, error: "Property listings are unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  try {
    const raw = await req.text();
    if (raw.length > 1_000_000) return Response.json({ ok: false, error: "Property record is too large. Upload images to managed storage." }, { status: 413 });
    const body = JSON.parse(raw) as { action?: string; property?: Property; id?: string };
    if (body.action !== "upsert" && body.action !== "delete") return Response.json({ ok: false, error: "Invalid action." }, { status: 400 });
    if (body.action === "upsert") {
      const property = body.property;
      if (!property || !property.id || !property.title?.trim() || !property.location?.trim() || !property.description?.trim() ||
          !Number.isFinite(Number(property.price)) || Number(property.price) <= 0 ||
          !["rent", "sale"].includes(property.type) || !PROPERTY_TYPES.has(property.propertyType) || !STATUSES.has(property.status) ||
          !Array.isArray(property.images) || property.images.length < 1 || property.images.length > 10 || property.images.some((image) => typeof image !== "string" || !image.startsWith("https://"))) {
        return Response.json({ ok: false, error: "Enter valid property details, price and HTTPS images." }, { status: 400 });
      }
      if (!Array.isArray(property.features) || property.features.length > 40) return Response.json({ ok: false, error: "Invalid property features." }, { status: 400 });
    }

    await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1).for("update");
      const store: Store = existing?.content && Array.isArray((existing.content as Store).properties)
        ? structuredClone(existing.content as Store) : { properties: [] };
      if (body.action === "upsert" && body.property) {
        const now = new Date().toISOString();
        const item: Property = { ...body.property, title: body.property.title.trim().slice(0, 180), location: body.property.location.trim().slice(0, 160), description: body.property.description.trim().slice(0, 8000), price: Number(body.property.price), createdAt: body.property.createdAt || now, updatedAt: now };
        const index = store.properties.findIndex((property) => property.id === item.id);
        if (index >= 0) store.properties[index] = item; else store.properties.unshift(item);
      } else if (body.action === "delete" && body.id) {
        store.properties = store.properties.filter((property) => property.id !== body.id);
      } else {
        throw new Error("A property id is required.");
      }
      if (existing) await tx.update(cmsContent).set({ content: store, updatedAt: new Date() }).where(eq(cmsContent.id, existing.id));
      else await tx.insert(cmsContent).values({ slug: SLUG, title: "Properties", content: store, isPublished: false });
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error("[PROPERTIES] Save failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Property could not be saved." }, { status: 503 });
  }
}
