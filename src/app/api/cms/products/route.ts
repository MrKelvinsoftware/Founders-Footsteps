import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { marketplaceReservations } from "@/db/schema";
import { and, inArray, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const SLUG = "cms-products";

export async function GET() {
  try {
    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, SLUG))
      .limit(1);

    if (row?.content) {
      const data = row.content as { products?: unknown[]; hidden?: string[] };
      return Response.json({
        ok: true,
        products: Array.isArray(data.products) ? data.products : [],
        hidden: Array.isArray(data.hidden) ? data.hidden : [],
      });
    }
    return Response.json({ ok: true, products: [], hidden: [] });
  } catch (error) {
    console.error("Error fetching products:", error);
    return Response.json(
      { ok: false, error: "Could not load the product catalogue.", products: [], hidden: [] },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.text();
    if (raw.length > 1_000_000) return Response.json({ ok: false, error: "Catalogue payload is too large. Upload images to object storage instead of embedding them." }, { status: 413 });
    const body = JSON.parse(raw) as { products?: unknown; hidden?: unknown };
    if (!Array.isArray(body.products) || !Array.isArray(body.hidden)) {
      return Response.json({ ok: false, error: "Products and hidden IDs must be arrays." }, { status: 400 });
    }

    const ids = new Set<string>();
    for (const entry of body.products) {
      if (!entry || typeof entry !== "object") {
        return Response.json({ ok: false, error: "A product entry is invalid." }, { status: 400 });
      }
      const product = entry as Record<string, unknown>;
      const id = typeof product.id === "string" ? product.id.trim() : "";
      const name = typeof product.name === "string" ? product.name.trim() : "";
      const price = Number(String(product.price ?? "").replace(/,/g, ""));
      const stock = product.inStock;

      const description = typeof product.description === "string" ? product.description.trim() : "";
      const category = typeof product.category === "string" ? product.category.trim() : "";
      const images = Array.isArray(product.images) ? product.images.filter((image): image is string => typeof image === "string") : [];
      if (!id || id.length > 120 || !name || name.length > 180 || !Number.isFinite(price) || price <= 0 || !category || category.length > 80 || description.length < 20 || description.length > 12000 || images.length < 1 || images.length > 8 || images.some((image) => !/^https:\/\//i.test(image))) {
        return Response.json(
          { ok: false, error: "Every product needs a unique ID, name and valid positive price." },
          { status: 400 },
        );
      }
      if (ids.has(id)) {
        return Response.json({ ok: false, error: `Duplicate product ID: ${id}` }, { status: 400 });
      }
      ids.add(id);

      if (stock === undefined || (!Number.isSafeInteger(Number(stock)) || Number(stock) < 0)) {
        return Response.json(
          { ok: false, error: `Stock for ${name} must be a non-negative whole number.` },
          { status: 400 },
        );
      }
    }

    if (body.hidden.some((id) => typeof id !== "string")) {
      return Response.json({ ok: false, error: "Hidden product IDs must be strings." }, { status: 400 });
    }

    const products = body.products;
    const hidden = [...new Set(body.hidden as string[])];
    const newProductMap = new Map((products as Array<Record<string, unknown>>).map((product) => [String(product.id), product]));

    // A product referenced by an active checkout or a paid, non-refunded order
    // cannot be deleted from the catalogue. Admin can hide it instead.
    const protectedReservations = await db.select({ items: marketplaceReservations.items })
      .from(marketplaceReservations)
      .where(inArray(marketplaceReservations.status, ["reserved", "payment_review", "paid"]));
    for (const reservation of protectedReservations) {
      const items = Array.isArray(reservation.items) ? reservation.items as Array<{ productId?: string; quantity?: number }> : [];
      for (const item of items) {
        if (!item.productId) continue;
        const replacement = newProductMap.get(item.productId);
        if (!replacement) return Response.json({ ok: false, error: `Product ${item.productId} is linked to an active or paid order. Hide it instead of deleting it.` }, { status: 409 });
        const stock = Number(replacement.inStock);
        if (!Number.isSafeInteger(stock) || stock < 0) return Response.json({ ok: false, error: `Stock for ${item.productId} is invalid.` }, { status: 400 });
      }
    }

    const content = { products, hidden };

    // Serialize admin edits with checkout stock decrements. Both operations
    // lock this same CMS row, so stale admin writes cannot restore sold stock.
    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT id FROM cms_content WHERE slug = ${SLUG} FOR UPDATE`);
      const activeHolds = await tx.select({ items: marketplaceReservations.items })
        .from(marketplaceReservations)
        .where(and(inArray(marketplaceReservations.status, ["reserved", "payment_review"]), gt(marketplaceReservations.expiresAt, new Date())));
      const held = new Map<string, number>();
      for (const reservation of activeHolds) {
        const reservationItems = Array.isArray(reservation.items) ? reservation.items as Array<{ productId?: string; quantity?: number }> : [];
        for (const item of reservationItems) if (item.productId && Number.isSafeInteger(Number(item.quantity))) held.set(item.productId, (held.get(item.productId) ?? 0) + Number(item.quantity));
      }
      for (const [productId, quantity] of held) {
        const product = newProductMap.get(productId);
        if (!product || Number(product.inStock) < quantity) throw new Error(`Cannot reduce or remove ${productId} below ${quantity} unit(s) currently reserved for checkout.`);
      }
      const [existing] = await tx
        .select({ id: cmsContent.id })
        .from(cmsContent)
        .where(eq(cmsContent.slug, SLUG))
        .limit(1);

      if (existing) {
        await tx
          .update(cmsContent)
          .set({ content, updatedAt: new Date() })
          .where(eq(cmsContent.slug, SLUG));
      } else {
        await tx.insert(cmsContent).values({
          slug: SLUG,
          title: "CMS Products",
          content,
        });
      }
    });

    revalidatePath("/", "page");
    revalidatePath("/marketplace", "page");
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error saving products:", error);
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not save products." },
      { status: 500 },
    );
  }
}
