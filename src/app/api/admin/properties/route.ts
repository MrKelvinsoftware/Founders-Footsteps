import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { NextRequest } from "next/server";

const SLUG = "admin-properties";

export type Property = {
  id: string;
  title: string;
  type: "rent" | "sale";
  propertyType: "apartment" | "house" | "commercial" | "land" | "office" | "warehouse";
  price: number;
  pricePeriod?: "monthly" | "yearly" | "total"; // for rentals
  location: string;
  address?: string;
  bedrooms?: number;
  bathrooms?: number;
  size?: number; // sqm
  floors?: number;
  parking?: number;
  images: string[];
  features: string[];
  description: string;
  status: "available" | "rented" | "sold" | "under_offer";
  isNew?: boolean;
  isFeatured?: boolean;
  agent?: string;
  agentPhone?: string;
  createdAt: string;
  updatedAt: string;
};

type Store = { properties: Property[] };

// GET — public (anyone can view listings)
export async function GET() {
  try {
    const [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const store = (row?.content as Store) ?? { properties: [] };
    return Response.json({ ok: true, data: store.properties ?? [] });
  } catch (e) {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// POST — admin only (create/update/delete property)
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { action, property, id } = body as {
      action: "upsert" | "delete";
      property?: Property;
      id?: string;
    };

    const [existing] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const store: Store = (existing?.content as Store) ?? { properties: [] };

    if (action === "upsert" && property) {
      const idx = store.properties.findIndex((p) => p.id === property.id);
      const now = new Date().toISOString();
      const item: Property = { ...property, updatedAt: now, createdAt: property.createdAt || now };
      if (idx >= 0) store.properties[idx] = item;
      else store.properties.unshift(item);
    } else if (action === "delete" && id) {
      store.properties = store.properties.filter((p) => p.id !== id);
    }

    if (existing) {
      await db.update(cmsContent).set({ content: store, updatedAt: new Date() }).where(eq(cmsContent.slug, SLUG));
    } else {
      await db.insert(cmsContent).values({ slug: SLUG, title: "Properties", content: store });
    }

    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
