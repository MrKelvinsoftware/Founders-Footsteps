/** CMS row that holds the shipment collection. */
export const SHIPMENTS_SLUG = "platform-shipments";

// ──────────────────────────────────────────────────────────────────────────
// Shipment types + timeline rules — PURE, client-safe.
//
// Kept separate from @/lib/shipments (which is `server-only` because it talks
// to the database) so the tracking UI can share the exact same definitions and
// milestone rules as the API without pulling the pg driver into the browser.
// ──────────────────────────────────────────────────────────────────────────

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

export type ShipmentType = "domestic" | "sea" | "air" | "marketplace";

export type Shipment = {
  id: string;
  trackingNumber: string;
  type: ShipmentType;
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
  /** Paystack reference the booking was paid with — used for idempotency. */
  paymentRef?: string;
  /** Human label for the service booked, e.g. "Air Freight · Express". */
  serviceLabel?: string;
};

export type ShipmentStore = { shipments: Shipment[] };

export const SHIPMENT_TYPES: ShipmentType[] = ["domestic", "sea", "air", "marketplace"];

export const STATUS_LABELS: Record<ShipmentStatus, string> = {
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

/**
 * Statuses that only make sense for a particular mode of transport.
 *
 * The original tracker used one linear list for every shipment, so a domestic
 * van delivery showed "Arrived at Port" and "Clearing Customs" as milestones
 * it would never reach — the progress bar could never complete.
 */
const SEA_ONLY: ShipmentStatus[] = ["arrived_port"];
const AIR_SEA_ONLY: ShipmentStatus[] = ["clearing_customs"];
const PICKUP_ONLY: ShipmentStatus[] = ["at_pickup_point"];

/** The ordered milestone list a given shipment type actually travels. */
export function timelineFor(type: ShipmentType): ShipmentStatus[] {
  const all: ShipmentStatus[] = [
    "order_placed",
    "payment_confirmed",
    "processing",
    "dispatched",
    "in_transit",
    "arrived_port",
    "clearing_customs",
    "out_for_delivery",
    "at_pickup_point",
    "delivered",
  ];

  return all.filter((s) => {
    if (SEA_ONLY.includes(s) && type !== "sea") return false;
    if (AIR_SEA_ONLY.includes(s) && type !== "sea" && type !== "air") return false;
    if (PICKUP_ONLY.includes(s) && type !== "marketplace") return false;
    return true;
  });
}

/**
 * Index of the shipment's current status within its own timeline, or -1.
 *
 * `cancelled` is deliberately excluded from every timeline — a cancelled
 * shipment has no forward progress to display.
 */
export function progressIndex(type: ShipmentType, status: ShipmentStatus): number {
  if (status === "cancelled") return -1;
  return timelineFor(type).indexOf(status);
}

/** Percentage complete (0–100) for the progress bar. */
export function progressPercent(type: ShipmentType, status: ShipmentStatus): number {
  const steps = timelineFor(type);
  const idx = progressIndex(type, status);
  if (idx < 0 || steps.length < 2) return 0;
  return Math.round((idx / (steps.length - 1)) * 100);
}

/** The conventional prefix per mode of transport (e.g. air → AF0). */
const TRACKING_PREFIX: Record<ShipmentType, string> = {
  domestic: "DOM",
  sea: "SM0",
  air: "AF0",
  marketplace: "MKT",
};

/** e.g. AF010126X7Q2M — prefix + DDMMYY + 5 random chars. */
export function generateTrackingNumber(type: ShipmentType): string {
  const d = new Date();
  const date = `${String(d.getDate()).padStart(2, "0")}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getFullYear(),
  ).slice(-2)}`;
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rand = Array.from(bytes).map((value) => alphabet[value % alphabet.length]).join("");
  return `${TRACKING_PREFIX[type] ?? "FF0"}${date}${rand}`;
}

