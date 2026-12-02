import "server-only";

import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { products as seedProducts, type Product } from "@/lib/products";

/**
 * The single source of truth for "which products are for sale right now".
 *
 * The catalogue is the built-in seed list MERGED with whatever an admin has
 * changed in the dashboard (stored under the `cms-products` CMS row):
 *   • hidden products are removed,
 *   • edited products (price, images, stock…) override the seed values,
 *   • brand-new admin products are added at the front.
 *
 * Both the marketplace page and the homepage showcase read from here, so a
 * product an admin hides — or re-prices — changes everywhere at once. (The
 * homepage rail used to import the raw seed list and ignored admin changes.)
 *
 * If the database is unreachable the seed list is returned, so the storefront
 * never goes blank.
 */
export async function getCatalogue(): Promise<Product[]> {
  try {
    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, "cms-products"))
      .limit(1);

    if (row?.content) {
      const data = row.content as { products?: Product[]; hidden?: string[] };
      const custom = data.products ?? [];
      const hidden = new Set(data.hidden ?? []);

      const customById = new Map(custom.map((c) => [c.id, c]));
      const seedIds = new Set(seedProducts.map((s) => s.id));

      const visibleSeeds = seedProducts
        .filter((s) => !hidden.has(s.id))
        .map((s) => (customById.has(s.id) ? { ...s, ...customById.get(s.id)! } : s));

      const brandNew = custom.filter((c) => !seedIds.has(c.id) && !hidden.has(c.id));

      return [...brandNew, ...visibleSeeds];
    }
  } catch (e) {
    console.error("getCatalogue: falling back to seed products:", e);
  }
  return seedProducts;
}
