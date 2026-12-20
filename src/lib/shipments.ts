import "server-only";

import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";

// Pure domain rules (types, timelines, tracking-number format) live in their
// own client-safe module so the tracking UI and this server module cannot
// drift apart.
//
// NOTE: `export *` only re-exports for consumers — it does NOT bring the
// names into this module's scope, so they are imported explicitly too.
import {
  SHIPMENTS_SLUG,
  type Shipment,
  type ShipmentStore,
} from "./shipmentTypes";
export * from "./shipmentTypes";

/** Read the whole shipment store. Returns an empty store if unset. */
export async function loadShipments(): Promise<ShipmentStore> {
  try {
    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, SHIPMENTS_SLUG))
      .limit(1);
    const content = row?.content as ShipmentStore | null;
    if (content && Array.isArray(content.shipments)) return content;
  } catch (e) {
    console.error("[SHIPMENTS] load failed:", e);
  }
  return { shipments: [] };
}

/** Persist the whole store (insert-or-update). */
export async function saveShipments(store: ShipmentStore): Promise<void> {
  const [existing] = await db
    .select({ id: cmsContent.id })
    .from(cmsContent)
    .where(eq(cmsContent.slug, SHIPMENTS_SLUG))
    .limit(1);

  if (existing) {
    await db
      .update(cmsContent)
      .set({ content: store, updatedAt: new Date() })
      .where(eq(cmsContent.slug, SHIPMENTS_SLUG));
  } else {
    await db.insert(cmsContent).values({
      slug: SHIPMENTS_SLUG,
      title: "Shipments",
      content: store,
      isPublished: true,
    });
  }
}

/** Case-insensitive lookup by tracking number. */
export function findByTracking(store: ShipmentStore, tracking: string): Shipment | undefined {
  const q = tracking.trim().toLowerCase();
  if (!q) return undefined;
  return store.shipments.find((s) => s.trackingNumber.toLowerCase() === q);
}

/** Idempotency lookup — one shipment per paid booking. */
export function findByPaymentRef(store: ShipmentStore, reference: string): Shipment | undefined {
  const q = reference.trim();
  if (!q) return undefined;
  return store.shipments.find((s) => s.paymentRef === q);
}

/** Atomically read-modify-write the CMS shipment collection. Concurrent admin
 * updates cannot silently overwrite one another. */
export async function mutateShipments<T>(mutator: (store: ShipmentStore) => T | Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, SHIPMENTS_SLUG)).limit(1).for("update");
    const content = row?.content as ShipmentStore | null;
    const store: ShipmentStore = content && Array.isArray(content.shipments) ? structuredClone(content) : { shipments: [] };
    const result = await mutator(store);
    if (row) await tx.update(cmsContent).set({ content: store, updatedAt: new Date() }).where(eq(cmsContent.id, row.id));
    else await tx.insert(cmsContent).values({ slug: SHIPMENTS_SLUG, title: "Shipments", content: store, isPublished: false });
    return result;
  });
}
