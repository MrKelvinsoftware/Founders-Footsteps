import { sendEmail } from "@/lib/email";
import { STATUS_LABELS, type Shipment, type ShipmentEvent } from "@/lib/shipments";

/**
 * Transactional shipment emails.
 *
 * Kept out of the API routes so both the booking route and the admin route
 * send byte-identical messages — previously the template lived inside the
 * admin route and could drift from anything else that needed to notify.
 */

const ICONS: Record<string, string> = {
  sea: "🚢",
  air: "✈️",
  marketplace: "📦",
  domestic: "🚚",
};

function trackingUrl(trackingNumber: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://founders-footsteps.vercel.app";
  return `${base}/track?tracking=${encodeURIComponent(trackingNumber)}`;
}

export async function sendShipmentEmail(
  shipment: Shipment,
  action: "created" | "update",
  event?: ShipmentEvent,
): Promise<void> {
  if (!shipment.customerEmail) return;

  const icon = ICONS[shipment.type] ?? "🚚";
  const statusLabel = STATUS_LABELS[shipment.currentStatus] ?? shipment.currentStatus;

  const heading =
    action === "created"
      ? `${icon} Your tracking number`
      : `${icon} Shipment update`;

  const intro =
    action === "created"
      ? `Hi ${shipment.customerName}, your shipment is registered. Use the number below to track it any time.`
      : `Hi ${shipment.customerName}, your shipment status has changed.`;

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f5ebdd;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:520px;margin:28px auto;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 4px 20px rgba(59,36,26,.10);">
  <div style="background:#3b241a;padding:24px;text-align:center;">
    <span style="color:#f5ebdd;font-size:18px;font-weight:700;">Founders &amp; Footsteps · Logistics</span>
  </div>
  <div style="padding:28px;">
    <h2 style="color:#3b241a;font-size:20px;margin:0 0 8px;">${heading}</h2>
    <p style="color:#7a6455;font-size:13px;">${intro}</p>

    <div style="background:#f5ebdd;border:1px solid #dccbb5;border-radius:12px;padding:18px;margin:20px 0;text-align:center;">
      <p style="color:#a8794e;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 6px;">Tracking number</p>
      <p style="color:#3b241a;font-size:24px;font-weight:900;letter-spacing:3px;margin:0;font-family:monospace;">${shipment.trackingNumber}</p>
      <p style="color:#7a6455;font-size:12px;margin:8px 0 0;">${shipment.type === "sea" ? "Sea freight" : shipment.type === "air" ? "Air freight" : shipment.type === "marketplace" ? "Marketplace order" : "Domestic delivery"}</p>
    </div>

    <table style="width:100%;font-size:13px;border-collapse:collapse;">
      <tr><td style="color:#7a6455;padding:5px 0;">Status</td><td style="color:#a8794e;font-weight:700;text-align:right;">${statusLabel}</td></tr>
      <tr><td style="color:#7a6455;padding:5px 0;">From</td><td style="color:#3b241a;font-weight:600;text-align:right;">${shipment.origin}</td></tr>
      <tr><td style="color:#7a6455;padding:5px 0;">To</td><td style="color:#3b241a;font-weight:600;text-align:right;">${shipment.destination}</td></tr>
      <tr><td style="color:#7a6455;padding:5px 0;">Current location</td><td style="color:#3b241a;font-weight:600;text-align:right;">${shipment.currentLocation}</td></tr>
      ${
        shipment.estimatedDelivery
          ? `<tr><td style="color:#7a6455;padding:5px 0;">Estimated delivery</td><td style="color:#3b241a;font-weight:600;text-align:right;">${shipment.estimatedDelivery}</td></tr>`
          : ""
      }
    </table>

    ${
      event
        ? `<div style="background:#f5ebdd;border-radius:10px;padding:14px;margin-top:16px;font-size:13px;color:#3b241a;">${event.description}</div>`
        : ""
    }

    <p style="margin-top:22px;text-align:center;">
      <a href="${trackingUrl(shipment.trackingNumber)}" style="display:inline-block;background:#3b241a;color:#f5ebdd;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;font-size:13px;">Track my shipment</a>
    </p>
    <p style="margin-top:14px;font-size:12px;color:#a8917f;text-align:center;">or visit ${trackingUrl(shipment.trackingNumber)}</p>
  </div>
  <div style="background:#f5ebdd;border-top:1px solid #dccbb5;padding:16px;text-align:center;">
    <p style="color:#a8917f;font-size:11px;margin:0;">Founders &amp; Footsteps · 0261404904 · Accra, Ghana</p>
  </div>
</div></body></html>`;

  await sendEmail({
    to: shipment.customerEmail,
    subject:
      action === "created"
        ? `${icon} Tracking number — ${shipment.trackingNumber}`
        : `${icon} Shipment update — ${shipment.trackingNumber}`,
    html,
  });
}
