import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { NextRequest } from "next/server";
import { sendEmail } from "@/lib/email";

const SLUG = "platform-shipments";

export type ShipmentStatus =
  | "order_placed"
  | "payment_confirmed"
  | "processing"
  | "dispatched"
  | "in_transit"
  | "arrived_port"
  | "clearing_customs"
  | "out_for_delivery"
  | "at_pickup_point"
  | "delivered"
  | "cancelled";

export type ShipmentEvent = {
  status: ShipmentStatus;
  location: string;
  description: string;
  timestamp: string;
  reached?: boolean;
};

export type Shipment = {
  id: string;
  trackingNumber: string;
  type: "domestic" | "sea" | "air" | "marketplace";
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  origin: string;
  destination: string;
  description: string;
  weight?: number;
  estimatedDelivery: string;
  loadingDate?: string;
  currentStatus: ShipmentStatus;
  currentLocation: string;
  events: ShipmentEvent[];
  createdAt: string;
  updatedAt: string;
  submissionId?: string;
};

type Store = { shipments: Shipment[] };

const STATUS_LABELS: Record<ShipmentStatus, string> = {
  order_placed: "Order Placed",
  payment_confirmed: "Payment Confirmed",
  processing: "Processing",
  dispatched: "Dispatched",
  in_transit: "In Transit",
  arrived_port: "Arrived at Port",
  clearing_customs: "Clearing Customs",
  out_for_delivery: "Out for Delivery",
  at_pickup_point: "At Pickup Point",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// GET — public tracking by tracking number
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const trackingNo = searchParams.get("tracking");

    const [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const store = (row?.content as Store) ?? { shipments: [] };

    if (trackingNo) {
      const shipment = store.shipments.find(
        (s) => s.trackingNumber.toLowerCase() === trackingNo.toLowerCase()
      );
      if (!shipment) return Response.json({ ok: false, error: "Tracking number not found" }, { status: 404 });
      return Response.json({ ok: true, data: shipment });
    }

    // Admin list (no tracking filter = return all)
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    return Response.json({ ok: true, data: store.shipments });
  } catch (e) {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// POST — admin creates/updates shipment
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { action, shipment, id, statusUpdate } = body as {
      action: "create" | "update" | "add_event" | "delete";
      shipment?: Partial<Shipment>;
      id?: string;
      statusUpdate?: { status: ShipmentStatus; location: string; description: string };
    };

    const [existing] = await db.select().from(cmsContent).where(eq(cmsContent.slug, SLUG)).limit(1);
    const store: Store = (existing?.content as Store) ?? { shipments: [] };

    if (action === "create" && shipment) {
      const now = new Date().toISOString();
      const newShipment: Shipment = {
        id: `shp_${Date.now()}`,
        trackingNumber: shipment.trackingNumber || generateTrackingNumber(shipment.type || "domestic"),
        type: shipment.type || "domestic",
        customerName: shipment.customerName || "",
        customerEmail: shipment.customerEmail || "",
        customerPhone: shipment.customerPhone,
        origin: shipment.origin || "Accra, Ghana",
        destination: shipment.destination || "",
        description: shipment.description || "",
        weight: shipment.weight,
        estimatedDelivery: shipment.estimatedDelivery || "",
        loadingDate: shipment.loadingDate,
        currentStatus: "order_placed",
        currentLocation: shipment.origin || "Accra, Ghana",
        events: [{
          status: "order_placed",
          location: shipment.origin || "Accra, Ghana",
          description: "Shipment created and order confirmed",
          timestamp: now,
          reached: true,
        }],
        createdAt: now,
        updatedAt: now,
        submissionId: shipment.submissionId,
      };
      store.shipments.unshift(newShipment);

      // Notify customer
      if (newShipment.customerEmail) {
        await sendShipmentEmail(newShipment, "created");
      }
    }

    if (action === "update" && id && shipment) {
      const idx = store.shipments.findIndex((s) => s.id === id);
      if (idx >= 0) {
        store.shipments[idx] = { ...store.shipments[idx], ...shipment, updatedAt: new Date().toISOString() };
      }
    }

    if (action === "add_event" && id && statusUpdate) {
      const idx = store.shipments.findIndex((s) => s.id === id);
      if (idx >= 0) {
        const sh = store.shipments[idx];
        const event: ShipmentEvent = {
          status: statusUpdate.status,
          location: statusUpdate.location,
          description: statusUpdate.description,
          timestamp: new Date().toISOString(),
          reached: true,
        };
        sh.events.push(event);
        sh.currentStatus = statusUpdate.status;
        sh.currentLocation = statusUpdate.location;
        sh.updatedAt = new Date().toISOString();
        store.shipments[idx] = sh;

        // Notify customer of update
        if (sh.customerEmail) {
          await sendShipmentEmail(sh, "update", event);
        }
      }
    }

    if (action === "delete" && id) {
      store.shipments = store.shipments.filter((s) => s.id !== id);
    }

    if (existing) {
      await db.update(cmsContent).set({ content: store, updatedAt: new Date() }).where(eq(cmsContent.slug, SLUG));
    } else {
      await db.insert(cmsContent).values({ slug: SLUG, title: "Shipments", content: store });
    }

    return Response.json({ ok: true, data: store.shipments.find(s => s.id === id) });
  } catch (e) {
    console.error("[SHIPMENTS]", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

function generateTrackingNumber(type: string): string {
  const prefix = { domestic: "DOM", sea: "SM0", air: "AF0", marketplace: "MKT" }[type] || "FF0";
  const date = new Date();
  const d = `${String(date.getDate()).padStart(2,"0")}${String(date.getMonth()+1).padStart(2,"0")}${String(date.getFullYear()).slice(-2)}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}${d}${rand}`;
}

async function sendShipmentEmail(sh: Shipment, action: "created" | "update", event?: ShipmentEvent) {
  const statusLabel = STATUS_LABELS[sh.currentStatus] || sh.currentStatus;
  const icon = sh.type === "sea" ? "🚢" : sh.type === "air" ? "✈️" : sh.type === "marketplace" ? "📦" : "🚚";

  const content = action === "created"
    ? `<h2 style="color:#1e293b;font-size:20px;margin:0 0 8px;">${icon} Shipment Created!</h2>
       <p style="color:#64748b;font-size:13px;">Hi ${sh.customerName}, your shipment has been registered in our system.</p>`
    : `<h2 style="color:#1e293b;font-size:20px;margin:0 0 8px;">${icon} Shipment Update</h2>
       <p style="color:#64748b;font-size:13px;">Hi ${sh.customerName}, your shipment status has been updated.</p>`;

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:520px;margin:28px auto;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08);">
  <div style="background:linear-gradient(135deg,#0891b2,#2563eb);padding:24px;text-align:center;">
    <span style="color:#fff;font-size:18px;font-weight:700;">Founders &amp; Footsteps · Logistics</span>
  </div>
  <div style="padding:28px;">
    ${content}
    <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:18px;margin:20px 0;">
      <p style="color:#0369a1;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;">Tracking Number</p>
      <p style="color:#1e293b;font-size:22px;font-weight:900;letter-spacing:3px;margin:0;font-family:monospace;">${sh.trackingNumber}</p>
    </div>
    <table style="width:100%;font-size:13px;border-collapse:collapse;">
      <tr><td style="color:#64748b;padding:5px 0;">Status</td><td style="color:#0891b2;font-weight:700;text-align:right;">${statusLabel}</td></tr>
      <tr><td style="color:#64748b;padding:5px 0;">Current Location</td><td style="color:#1e293b;font-weight:600;text-align:right;">${sh.currentLocation}</td></tr>
      ${sh.estimatedDelivery ? `<tr><td style="color:#64748b;padding:5px 0;">Estimated Delivery</td><td style="color:#1e293b;font-weight:600;text-align:right;">${sh.estimatedDelivery}</td></tr>` : ""}
    </table>
    ${event ? `<div style="background:#f8fafc;border-radius:10px;padding:14px;margin-top:16px;font-size:13px;color:#334155;">${event.description}</div>` : ""}
    <p style="margin-top:20px;font-size:12px;color:#94a3b8;text-align:center;">Track your shipment at <a href="https://founders-footsteps.vercel.app/track?tracking=${sh.trackingNumber}" style="color:#0891b2;">founders-footsteps.vercel.app/track</a></p>
  </div>
  <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px;text-align:center;">
    <p style="color:#94a3b8;font-size:11px;margin:0;">Founders &amp; Footsteps · 0261404904 · Accra, Ghana</p>
  </div>
</div></body></html>`;

  await sendEmail({ to: sh.customerEmail, subject: `${icon} Shipment ${action === "created" ? "Confirmed" : "Update"} — ${sh.trackingNumber}`, html });
}
