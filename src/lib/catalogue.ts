import "server-only";

import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { products as seedProducts, type Product } from "@/lib/products";

const PRODUCTS_SLUG = "cms-products";

type CatalogueContent = {
  products?: Product[];
  hidden?: string[];
};

/**
 * Merge the built-in catalogue with administrator-managed overrides.
 * Product IDs remain the stable string IDs used by the storefront and cart.
 */
export function mergeCatalogueContent(content: unknown): Product[] {
  const data = content && typeof content === "object"
    ? content as CatalogueContent
    : {};
  const custom = Array.isArray(data.products)
    ? data.products.filter((item): item is Product =>
        !!item && typeof item === "object" &&
        typeof (item as Product).id === "string" &&
        typeof (item as Product).name === "string" &&
        typeof (item as Product).price === "string")
    : [];
  const hidden = new Set(Array.isArray(data.hidden)
    ? data.hidden.filter((id): id is string => typeof id === "string")
    : []);

  const customById = new Map(custom.map((product) => [product.id, product]));
  const seedIds = new Set(seedProducts.map((product) => product.id));

  const visibleSeeds = seedProducts
    .filter((product) => !hidden.has(product.id))
    .map((product) => {
      const override = customById.get(product.id);
      return override ? { ...product, ...override } : product;
    });

  const brandNew = custom.filter(
    (product) => !seedIds.has(product.id) && !hidden.has(product.id),
  );

  return [...brandNew, ...visibleSeeds];
}

/**
 * Storefront pages may show the built-in catalogue if Neon is temporarily
 * unavailable. Checkout calls getCatalogue({ fallbackToSeed: false }) so a
 * database outage can never be mistaken for confirmed stock or pricing.
 */
export async function getCatalogue(
  options: { fallbackToSeed?: boolean } = {},
): Promise<Product[]> {
  try {
    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, PRODUCTS_SLUG))
      .limit(1);

    return mergeCatalogueContent(row?.content);
  } catch (error) {
    if (options.fallbackToSeed === false) throw error;
    console.error("getCatalogue: falling back to seed products:", error);
    return seedProducts;
  }
}
