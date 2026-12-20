import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import { mutateShipments, loadShipments, findByTracking, STATUS_LABELS, type Shipment, type ShipmentStatus, type ShipmentEvent } from "@/lib/shipments";
import { generateTrackingNumber } from "@/lib/shipmentTypes";
import { sendShipmentEmail } from "@/lib/shipmentEmail";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { db } from "@/db";
import { submissions, orderStatusEvents } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";
export type { Shipment, ShipmentStatus, ShipmentEvent };
export { STATUS_LABELS };


function publicText(value: unknown, max = 500): string {
  return String(value ?? "")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[contact details hidden]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[contact details hidden]")
    .replace(/https?:\/\/\S+/g, "")
    .slice(0, max);
}
function publicLocation(value: unknown): string {
  const text = publicText(value, 160);
  if (/\b(street|st\.|road|rd\.|house|plot|apartment|flat|unit|no\.)\b/i.test(text)) return "In transit";
  const parts = text.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join(", ") : (text || "In transit");
}

function mapOrderStatus(status: string): ShipmentStatus {
  if (["shipped"].includes(status)) return "dispatched";
  if (status === "at_pickup") return "at_pickup_point";
  if (status === "out_for_delivery") return "out_for_delivery";
  if (["delivered", "completed"].includes(status)) return "delivered";
  if (["cancelled", "rejected", "refunded"].includes(status)) return "cancelled";
  if (["accepted", "processing", "payment_review", "refund_pending"].includes(status)) return "processing";
  if (status === "pending" || status === "reviewed") return "payment_confirmed";
  return "order_placed";
}

function mapEventStatus(status: string): ShipmentStatus {
  return mapOrderStatus(status);
}

export async function GET(req: NextRequest) {
  try {
    const trackingNo = req.nextUrl.searchParams.get("tracking")?.trim() || "";
    if (trackingNo) {
      if (await rateLimit(getClientIp(req), "tracking-lookup", 12, 10 * 60 * 1000)) {
        return Response.json({ ok: false, error: "Too many tracking lookups. Please wait before trying again." }, { status: 429 });
      }

      const store = await loadShipments();
      const shipment = findByTracking(store, trackingNo);
      if (shipment) {
        // Tracking references are bearer tokens. Never return names, emails or
        // phone numbers to an unauthenticated tracking lookup.
        const safe = {
          ...shipment,
          customerName: "",
          customerEmail: "",
          customerPhone: undefined,
          origin: "Origin on file",
          destination: "Destination on file",
          description: publicText(shipment.description || "Shipment update", 500),
          currentLocation: publicLocation(shipment.currentLocation),
          events: shipment.events.map((event) => ({ ...event, location: publicLocation(event.location), description: publicText(event.description, 300) })),
        };
        return Response.json({ ok: true, data: safe }, { headers: { "Cache-Control": "no-store" } });
      }

      const [found] = await db.select().from(submissions)
        .where(and(eq(submissions.type, "marketplace"), sql`lower(${submissions.payload}->>'trackingNumber') = lower(${trackingNo})`))
        .limit(1);
      if (!found) return Response.json({ ok: false, error: "No order or shipment matches that tracking number." }, { status: 404, headers: { "Cache-Control": "no-store" } });

      const payload = (found.payload as Record<string, unknown>) ?? {};
      const delivery = (payload.delivery as Record<string, unknown>) ?? {};
      const items = Array.isArray(payload.items) ? payload.items as Array<{ name?: string; quantity?: number }> : [];
      const history = await db.select().from(orderStatusEvents).where(eq(orderStatusEvents.submissionId, found.id)).orderBy(orderStatusEvents.createdAt);
      const events: ShipmentEvent[] = history.filter((event) => event.isCustomerVisible).map((event) => ({
        status: mapEventStatus(event.toStatus),
        location: publicLocation(delivery.region || "Ghana"),
        description: publicText(event.note || `Order status updated to ${event.toStatus.replace(/_/g, " ")}`, 300),
        timestamp: event.createdAt.toISOString(),
        reached: true,
      }));
      const currentStatus = mapOrderStatus(found.status);
      const safeOrder: Shipment = {
        id: found.id,
        trackingNumber: trackingNo,
        type: "marketplace",
        customerName: "",
        customerEmail: "",
        origin: "Founders & Footsteps, Ghana",
        destination: typeof delivery.region === "string" ? delivery.region : "Ghana",
        description: publicText(items.map((item) => `${Number(item.quantity) || 1} × ${String(item.name || "Item").slice(0, 120)}`).join(", "), 500),
        estimatedDelivery: "",
        currentStatus,
        currentLocation: typeof delivery.region === "string" ? delivery.region : "Ghana",
        events,
        createdAt: found.createdAt.toISOString(),
        updatedAt: found.updatedAt.toISOString(),
        submissionId: found.id,
      };
      return Response.json({ ok: true, data: safeOrder }, { headers: { "Cache-Control": "no-store" } });
    }

    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    const store = await loadShipments();
    return Response.json({ ok: true, data: store.shipments }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[SHIPMENTS] GET failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not load tracking information." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  try {
    const body = await req.json() as {
      action?: "create" | "update" | "add_event" | "delete";
      shipment?: Partial<Shipment>;
      id?: string;
      statusUpdate?: { status: ShipmentStatus; location: string; description: string };
    };
    let touched: Shipment | undefined;
    let notifyEvent: ShipmentEvent | undefined;
    let notifyAction: "created" | "update" | undefined;

    const result = await mutateShipments((store) => {
      const now = new Date().toISOString();
      if (body.action === "create" && body.shipment) {
        const source = body.shipment;
        const type = source.type ?? "domestic";
        if (!["domestic", "sea", "air"].includes(type)) throw new Error("Invalid shipment type.");
        const email = String(source.customerEmail || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !source.destination) throw new Error("Customer email and destination are required.");
        const origin = String(source.origin || "Accra, Ghana").slice(0, 160);
        touched = {
          id: randomUUID(), trackingNumber: generateTrackingNumber(type), type,
          customerName: String(source.customerName || "").slice(0, 120), customerEmail: email,
          customerPhone: String(source.customerPhone || "").slice(0, 30), origin,
          destination: String(source.destination).slice(0, 160), description: String(source.description || "").slice(0, 500),
          weight: Number.isFinite(Number(source.weight)) ? Number(source.weight) : undefined,
          estimatedDelivery: String(source.estimatedDelivery || "").slice(0, 120), loadingDate: source.loadingDate,
          currentStatus: "order_placed", currentLocation: origin,
          events: [{ status: "order_placed", location: origin, description: "Shipment record created.", timestamp: now, reached: true }],
          createdAt: now, updatedAt: now, submissionId: source.submissionId, serviceLabel: String(source.serviceLabel || "").slice(0, 120),
        };
        store.shipments.unshift(touched);
        notifyAction = "created";
      } else if (body.action === "update" && body.id && body.shipment) {
        const idx = store.shipments.findIndex((shipment) => shipment.id === body.id);
        if (idx < 0) throw new Error("Shipment not found.");
        const patch = body.shipment;
        store.shipments[idx] = {
          ...store.shipments[idx],
          ...(patch.origin ? { origin: String(patch.origin).slice(0, 160) } : {}),
          ...(patch.destination ? { destination: String(patch.destination).slice(0, 160) } : {}),
          ...(patch.description !== undefined ? { description: String(patch.description).slice(0, 500) } : {}),
          ...(patch.estimatedDelivery !== undefined ? { estimatedDelivery: String(patch.estimatedDelivery).slice(0, 120) } : {}),
          ...(patch.loadingDate !== undefined ? { loadingDate: patch.loadingDate } : {}),
          ...(patch.serviceLabel !== undefined ? { serviceLabel: String(patch.serviceLabel).slice(0, 120) } : {}),
          updatedAt: now,
        };
        touched = store.shipments[idx];
      } else if (body.action === "add_event" && body.id && body.statusUpdate) {
        const idx = store.shipments.findIndex((shipment) => shipment.id === body.id);
        if (idx < 0) throw new Error("Shipment not found.");
        const update = body.statusUpdate;
        if (!Object.prototype.hasOwnProperty.call(STATUS_LABELS, update.status) || !update.location?.trim() || !update.description?.trim()) throw new Error("A valid status, location and description are required.");
        notifyEvent = { status: update.status, location: update.location.trim().slice(0, 160), description: update.description.trim().slice(0, 500), timestamp: now, reached: true };
        store.shipments[idx].events.push(notifyEvent);
        store.shipments[idx].currentStatus = update.status;
        store.shipments[idx].currentLocation = notifyEvent.location;
        store.shipments[idx].updatedAt = now;
        touched = store.shipments[idx];
        notifyAction = "update";
      } else if (body.action === "delete") {
        throw new Error("Shipment history is retained for tracking and audit. Mark the shipment cancelled instead.");
      } else {
        throw new Error("Invalid shipment action.");
      }
      return touched;
    });

    if (result && touched && notifyAction && touched.customerEmail) {
      await sendShipmentEmail(touched, notifyAction, notifyEvent).catch((error) => console.error("[SHIPMENTS] Email failed:", error instanceof Error ? error.message : "unknown error"));
    }
    return Response.json({ ok: true, data: result ?? null });
  } catch (error) {
    console.error("[SHIPMENTS] POST failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update shipment." }, { status: 400 });
  }
}
