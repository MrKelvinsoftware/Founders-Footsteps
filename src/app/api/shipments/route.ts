import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import {
  loadShipments,
  saveShipments,
  findByTracking,
  generateTrackingNumber,
  STATUS_LABELS,
  type Shipment,
  type ShipmentStatus,
  type ShipmentEvent,
} from "@/lib/shipments";
import { sendShipmentEmail } from "@/lib/shipmentEmail";

export const dynamic = "force-dynamic";

// Re-exported so existing imports (`@/app/api/shipments/route`) keep working —
// the canonical definitions now live in @/lib/shipments.
export type { Shipment, ShipmentStatus, ShipmentEvent };
export { STATUS_LABELS };

/**
 * GET /api/shipments?tracking=AF010126X7Q2M   → public lookup (no auth)
 * GET /api/shipments                            → full list (admin only)
 *
 * Public lookup is intentionally unauthenticated: customers track shipments
 * before/without an account. It only ever returns the single matching
 * shipment, never the list.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const trackingNo = searchParams.get("tracking");

    const store = await loadShipments();

    if (trackingNo && trackingNo.trim()) {
      const shipment = findByTracking(store, trackingNo);
      if (!shipment) {
        return Response.json(
          { ok: false, error: "No shipment matches that tracking number." },
          { status: 404 },
        );
      }
      return Response.json({ ok: true, data: shipment });
    }

    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    return Response.json({ ok: true, data: store.shipments });
  } catch (e) {
    console.error("[SHIPMENTS] GET failed:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

/**
 * POST /api/shipments — admin only.
 * actions: create | update | add_event | delete
 *
 * Customer bookings do NOT come through here; they go through
 * POST /api/shipments/book, which verifies payment first.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as {
      action: "create" | "update" | "add_event" | "delete";
      shipment?: Partial<Shipment>;
      id?: string;
      statusUpdate?: { status: ShipmentStatus; location: string; description: string };
    };

    const store = await loadShipments();
    const now = new Date().toISOString();
    let touched: Shipment | undefined;
    let notifyEvent: ShipmentEvent | undefined;
    let notifyAction: "created" | "update" | undefined;

    if (body.action === "create" && body.shipment) {
      const type = (body.shipment.type ?? "domestic") as Shipment["type"];
      const origin = body.shipment.origin || "Accra, Ghana";
      const created: Shipment = {
        id: `shp_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        trackingNumber: body.shipment.trackingNumber || generateTrackingNumber(type),
        type,
        customerName: body.shipment.customerName || "",
        customerEmail: body.shipment.customerEmail || "",
        customerPhone: body.shipment.customerPhone,
        origin,
        destination: body.shipment.destination || "",
        description: body.shipment.description || "",
        weight: body.shipment.weight,
        estimatedDelivery: body.shipment.estimatedDelivery || "",
        loadingDate: body.shipment.loadingDate,
        currentStatus: "order_placed",
        currentLocation: origin,
        events: [
          {
            status: "order_placed",
            location: origin,
            description: "Shipment created and order confirmed",
            timestamp: now,
            reached: true,
          },
        ],
        createdAt: now,
        updatedAt: now,
        submissionId: body.shipment.submissionId,
        serviceLabel: body.shipment.serviceLabel,
      };
      store.shipments.unshift(created);
      touched = created;
      notifyAction = "created";
    }

    if (body.action === "update" && body.id && body.shipment) {
      const idx = store.shipments.findIndex((s) => s.id === body.id);
      if (idx >= 0) {
        store.shipments[idx] = { ...store.shipments[idx], ...body.shipment, updatedAt: now };
        touched = store.shipments[idx];
      }
    }

    if (body.action === "add_event" && body.id && body.statusUpdate) {
      const idx = store.shipments.findIndex((s) => s.id === body.id);
      if (idx >= 0) {
        const sh = store.shipments[idx];
        const event: ShipmentEvent = {
          status: body.statusUpdate.status,
          location: body.statusUpdate.location,
          description: body.statusUpdate.description,
          timestamp: now,
          reached: true,
        };
        sh.events.push(event);
        sh.currentStatus = body.statusUpdate.status;
        sh.currentLocation = body.statusUpdate.location;
        sh.updatedAt = now;
        store.shipments[idx] = sh;
        touched = sh;
        notifyEvent = event;
        notifyAction = "update";
      }
    }

    if (body.action === "delete" && body.id) {
      store.shipments = store.shipments.filter((s) => s.id !== body.id);
    }

    await saveShipments(store);

    if (touched && notifyAction && touched.customerEmail) {
      try {
        await sendShipmentEmail(touched, notifyAction, notifyEvent);
      } catch (e) {
        console.error("[SHIPMENTS] notification email failed:", e);
      }
    }

    return Response.json({ ok: true, data: touched ?? null });
  } catch (e) {
    console.error("[SHIPMENTS] POST failed:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
