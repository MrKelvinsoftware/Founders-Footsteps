import "server-only";
import { sendEmail as unifiedSendEmail, getPublicSiteUrl } from "@/lib/email";

export function emailConfigured(): boolean {
  return !!((process.env.BREVO_API_KEY && process.env.EMAIL_FROM_EMAIL) || (process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL) || ((process.env.SMTP_HOST || process.env.GMAIL_USER) && (process.env.SMTP_PASSWORD || process.env.GMAIL_APP_PASSWORD)));
}
export function smsConfigured(): boolean { return false; }

export async function sendEmail(opts: { to: string; subject: string; html: string }): Promise<{ ok: boolean; error?: string }> {
  return unifiedSendEmail(opts);
}

// ── Email layout helpers ──────────────────────────────────────────────────────
const BRAND_COLOR = "#3B241A";
const ORANGE = "#A8794E";

function emailShell(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Founders &amp; Footsteps</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f1f5f9;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,${BRAND_COLOR} 0%,#4f46e5 100%);padding:32px;text-align:center;">
      <div style="display:inline-flex;align-items:center;gap:10px;">
        <div style="width:40px;height:40px;border-radius:10px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;">
          <span style="color:#fff;font-weight:900;font-size:20px;">F</span>
        </div>
        <div style="text-align:left;">
          <div style="color:#fff;font-size:18px;font-weight:700;">Founders &amp; Footsteps</div>
          
        </div>
      </div>
    </div>
    <!-- Body -->
    <div style="padding:32px;">
      ${content}
    </div>
    <!-- Footer -->
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:24px;text-align:center;">
      <p style="color:#64748b;font-size:12px;margin:0 0 8px;">
        Questions? Reply to this email or WhatsApp <a href="tel:+233261404904" style="color:${BRAND_COLOR};">0261404904</a>
      </p>
      <p style="color:#94a3b8;font-size:11px;margin:0;">
        &copy; ${new Date().getFullYear()} Founders &amp; Footsteps &middot; Ghana
      </p>
      ${getPublicSiteUrl() ? `<p style="color:#94a3b8;font-size:11px;margin:8px 0 0;"><a href="${getPublicSiteUrl()}" style="color:#94a3b8;">Visit our website</a></p>` : ""}
    </div>
  </div>
</body>
</html>`;
}

function statusBadge(color: string, text: string): string {
  return `<span style="display:inline-block;padding:4px 14px;border-radius:100px;background:${color}1a;color:${color};font-size:12px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;">${text}</span>`;
}

function trackingBox(number: string): string {
  return `<div style="background:#f8fafc;border:2px dashed #e2e8f0;border-radius:14px;padding:20px;text-align:center;margin:20px 0;">
    <p style="color:#64748b;font-size:12px;margin:0 0 6px;">Tracking / Reference Number</p>
    <p style="color:#1e293b;font-size:26px;font-weight:900;letter-spacing:3px;margin:0;">${number}</p>
  </div>`;
}

function divider(): string {
  return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">`;
}

function ctaButton(href: string, text: string, color = BRAND_COLOR): string {
  const base = getPublicSiteUrl();
  const target = href.startsWith("/") && base ? `${base}${href}` : href;
  if (!target || target.startsWith("/")) return `<p style="text-align:center;margin:24px 0;color:#64748b;">${text}</p>`;
  return `<div style="text-align:center;margin:24px 0;">
    <a href="${target}" style="display:inline-block;padding:14px 32px;background:${color};color:#fff;border-radius:100px;font-weight:700;font-size:15px;text-decoration:none;">${text}</a>
  </div>`;
}

// ── ─────────────────────────────────────────────────────────────────────────
// ORDER EMAILS
// ── ─────────────────────────────────────────────────────────────────────────

export interface OrderEmailData {
  trackingNumber: string;
  customerName: string;
  customerEmail: string;
  items?: Array<{ name: string; quantity: number; price: number }>;
  subtotal?: number;
  shipping?: number;
  total: number;
  currency?: string;
  paymentMethod?: string;
  deliveryAddress?: string;
  estimatedDelivery?: string;
  notes?: string;
}

function currencySymbol(c = "GHS") {
  return c === "GHS" ? "GH₵" : c === "USD" ? "$" : c;
}

// 1. Order Received ────────────────────────────────────────────────────────────
export async function sendOrderReceived(data: OrderEmailData) {
  const sym = currencySymbol(data.currency);
  const itemsHtml = data.items?.map(item => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;color:#1e293b;">${item.name}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;color:#64748b;text-align:center;">×${item.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;color:#1e293b;text-align:right;font-weight:600;">${sym}${(item.price * item.quantity).toLocaleString()}</td>
    </tr>`).join("") ?? "";

  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">🎉</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Order Confirmed!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, we&apos;ve received your order and it&apos;s being processed.</p>
    </div>
    ${statusBadge("#059669", "Order Received")}
    ${trackingBox(data.trackingNumber)}
    ${data.items?.length ? `
      <h3 style="color:#1e293b;font-size:15px;margin:20px 0 10px;">Order Summary</h3>
      <table style="width:100%;border-collapse:collapse;">${itemsHtml}</table>
      <div style="margin-top:16px;padding:16px;background:#f8fafc;border-radius:12px;">
        ${data.subtotal !== undefined ? `<div style="display:flex;justify-content:space-between;color:#64748b;font-size:13px;margin-bottom:6px;"><span>Subtotal</span><span>${sym}${data.subtotal.toLocaleString()}</span></div>` : ""}
        ${data.shipping !== undefined ? `<div style="display:flex;justify-content:space-between;color:#64748b;font-size:13px;margin-bottom:6px;"><span>Delivery</span><span>${data.shipping === 0 ? "<span style='color:#059669;'>Free</span>" : `${sym}${data.shipping}`}</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;color:#1e293b;font-size:17px;font-weight:700;border-top:1px solid #e2e8f0;padding-top:10px;margin-top:6px;"><span>Total</span><span>${sym}${data.total.toLocaleString()}</span></div>
      </div>
    ` : `<p style="color:#1e293b;font-size:16px;font-weight:700;text-align:center;">${sym}${data.total.toLocaleString()}</p>`}
    ${divider()}
    ${data.deliveryAddress ? `<p style="color:#64748b;font-size:13px;"><strong style="color:#1e293b;">Delivery address:</strong> ${data.deliveryAddress}</p>` : ""}
    ${data.estimatedDelivery ? `<p style="color:#64748b;font-size:13px;"><strong style="color:#1e293b;">Estimated delivery:</strong> ${data.estimatedDelivery}</p>` : ""}
    ${data.paymentMethod ? `<p style="color:#64748b;font-size:13px;"><strong style="color:#1e293b;">Payment:</strong> ${data.paymentMethod}</p>` : ""}
    <p style="color:#64748b;font-size:13px;">Our team will contact you shortly to confirm the details. Keep your tracking number handy!</p>
  `;

  return sendEmail({
    to: data.customerEmail,
    subject: `✅ Order Confirmed — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 2. Order Accepted / Processing ───────────────────────────────────────────────
export async function sendOrderAccepted(data: OrderEmailData) {
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">📦</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Your Order is Being Prepared!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, great news — your order has been accepted and is being packed.</p>
    </div>
    ${statusBadge("#2563eb", "Processing")}
    ${trackingBox(data.trackingNumber)}
    <div style="background:#eff6ff;border-radius:14px;padding:20px;margin:20px 0;">
      <h3 style="color:#1e40af;font-size:15px;margin:0 0 8px;">📋 What happens next?</h3>
      <ol style="color:#1e40af;font-size:14px;padding-left:20px;margin:0;line-height:2;">
        <li>Your items are being packed carefully</li>
        <li>We&apos;ll assign a delivery agent</li>
        <li>You&apos;ll get a notification when it&apos;s shipped</li>
      </ol>
    </div>
    ${data.estimatedDelivery ? `<p style="color:#64748b;font-size:13px;text-align:center;"><strong>Estimated delivery:</strong> ${data.estimatedDelivery}</p>` : ""}
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `📦 Order Processing — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 3. Order Shipped ─────────────────────────────────────────────────────────────
export async function sendOrderShipped(data: OrderEmailData & { driverName?: string; driverPhone?: string }) {
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">🚚</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Your Order is on the Way!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your order has been dispatched and is heading to you.</p>
    </div>
    ${statusBadge("#7c3aed", "Shipped")}
    ${trackingBox(data.trackingNumber)}
    ${data.driverName ? `
    <div style="background:#f5f3ff;border-radius:14px;padding:20px;margin:20px 0;">
      <h3 style="color:#5b21b6;font-size:15px;margin:0 0 12px;">🧑‍💼 Your Delivery Agent</h3>
      <p style="color:#1e293b;font-size:15px;font-weight:600;margin:0 0 4px;">${data.driverName}</p>
      ${data.driverPhone ? `<a href="tel:${data.driverPhone}" style="color:#7c3aed;font-size:14px;">${data.driverPhone}</a>` : ""}
    </div>` : ""}
    ${data.estimatedDelivery ? `
    <div style="background:#f8fafc;border-radius:12px;padding:16px;text-align:center;margin:16px 0;">
      <p style="color:#64748b;font-size:12px;margin:0 0 4px;">Estimated Arrival</p>
      <p style="color:#1e293b;font-size:18px;font-weight:700;margin:0;">${data.estimatedDelivery}</p>
    </div>` : ""}
    <p style="color:#64748b;font-size:13px;">Please ensure someone is available to receive the delivery. Have your tracking number ready: <strong>${data.trackingNumber}</strong></p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `🚚 Order Shipped — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 4. At Pickup Point ───────────────────────────────────────────────────────────
export async function sendOrderAtPickup(data: OrderEmailData & { pickupLocation?: string; pickupCode?: string }) {
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">📍</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Package at Pickup Point!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your order is waiting for you at the pickup location.</p>
    </div>
    ${statusBadge("#d97706", "At Pickup Point")}
    ${trackingBox(data.trackingNumber)}
    ${data.pickupLocation ? `
    <div style="background:#fffbeb;border:2px solid #fcd34d;border-radius:14px;padding:20px;margin:20px 0;">
      <h3 style="color:#92400e;font-size:15px;margin:0 0 8px;">📍 Pickup Location</h3>
      <p style="color:#1e293b;font-size:15px;font-weight:600;margin:0;">${data.pickupLocation}</p>
    </div>` : ""}
    ${data.pickupCode ? `
    <div style="background:#fef3c7;border-radius:14px;padding:20px;text-align:center;margin:20px 0;">
      <p style="color:#92400e;font-size:12px;margin:0 0 6px;text-transform:uppercase;letter-spacing:1px;">Pickup Code</p>
      <p style="color:#1e293b;font-size:32px;font-weight:900;letter-spacing:6px;margin:0;">${data.pickupCode}</p>
      <p style="color:#64748b;font-size:12px;margin:6px 0 0;">Show this code to collect your package</p>
    </div>` : ""}
    <div style="background:#fef3c7;border-radius:12px;padding:16px;margin:16px 0;">
      <p style="color:#92400e;font-size:13px;margin:0;font-weight:600;">⚠️ Please collect within 48 hours to avoid return charges.</p>
    </div>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `📍 Package at Pickup — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 5. Out for Delivery ──────────────────────────────────────────────────────────
export async function sendOrderOutForDelivery(data: OrderEmailData & { driverName?: string; driverPhone?: string }) {
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">🏃</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Out for Delivery!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your order is just minutes away — please be ready!</p>
    </div>
    ${statusBadge(ORANGE, "Out for Delivery")}
    ${trackingBox(data.trackingNumber)}
    <div style="background:#fff7ed;border:2px solid #fed7aa;border-radius:14px;padding:20px;margin:20px 0;text-align:center;">
      <p style="color:#ea580c;font-size:15px;font-weight:700;margin:0 0 4px;">🔔 Your delivery is on the way right now!</p>
      <p style="color:#c2410c;font-size:13px;margin:0;">Please be available at your delivery address.</p>
    </div>
    ${data.driverName ? `
    <div style="background:#f8fafc;border-radius:12px;padding:16px;margin:16px 0;">
      <p style="color:#64748b;font-size:12px;margin:0 0 4px;">Delivery Agent</p>
      <p style="color:#1e293b;font-size:15px;font-weight:600;margin:0 0 4px;">${data.driverName}</p>
      ${data.driverPhone ? `<a href="tel:${data.driverPhone}" style="color:${BRAND_COLOR};font-size:14px;font-weight:600;">${data.driverPhone}</a>` : ""}
    </div>` : ""}
    <p style="color:#64748b;font-size:13px;">If you are unavailable, the agent will call you on your registered number. Reference: <strong>${data.trackingNumber}</strong></p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `🏃 Out for Delivery — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 6. Order Delivered ───────────────────────────────────────────────────────────
export async function sendOrderDelivered(data: OrderEmailData) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">✅</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Delivered Successfully!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your order has been delivered. Thank you for shopping with us!</p>
    </div>
    ${statusBadge("#059669", "Delivered")}
    ${trackingBox(data.trackingNumber)}
    <div style="background:#f0fdf4;border-radius:14px;padding:20px;margin:20px 0;text-align:center;">
      <p style="color:#166534;font-size:15px;font-weight:700;margin:0 0 8px;">🎉 Enjoy your purchase!</p>
      <p style="color:#14532d;font-size:13px;margin:0;">Total paid: <strong>${sym}${data.total.toLocaleString()}</strong></p>
    </div>
    <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0;">
      <h3 style="color:#1e293b;font-size:14px;margin:0 0 12px;">How was your experience?</h3>
      <p style="color:#64748b;font-size:13px;margin:0;">We'd love your feedback. Reply to this email or WhatsApp us at 0261404904.</p>
    </div>
    ${ctaButton("/marketplace", "Shop Again", ORANGE)}
    <p style="color:#64748b;font-size:13px;text-align:center;">If you have any issues with your order, contact us within 48 hours.</p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `✅ Delivered — ${data.trackingNumber}`,
    html: emailShell(content),
  });
}

// 7. Payment Confirmed ─────────────────────────────────────────────────────────
export async function sendPaymentConfirmed(data: {
  customerName: string;
  customerEmail: string;
  trackingNumber: string;
  amount: number;
  currency?: string;
  paymentRef: string;
  paymentMethod?: string;
}) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">💳</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Payment Successful!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your payment has been received and confirmed.</p>
    </div>
    ${statusBadge("#059669", "Payment Confirmed")}
    <div style="background:#f0fdf4;border:2px solid #bbf7d0;border-radius:14px;padding:24px;margin:20px 0;text-align:center;">
      <p style="color:#166534;font-size:13px;margin:0 0 8px;text-transform:uppercase;letter-spacing:1px;">Amount Paid</p>
      <p style="color:#1e293b;font-size:40px;font-weight:900;margin:0;">${sym}${data.amount.toLocaleString()}</p>
      ${data.paymentMethod ? `<p style="color:#64748b;font-size:13px;margin:8px 0 0;">via ${data.paymentMethod}</p>` : ""}
    </div>
    <div style="background:#f8fafc;border-radius:12px;padding:16px;margin:16px 0;">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span style="color:#64748b;font-size:13px;">Order Reference</span><strong style="color:#1e293b;font-size:13px;">${data.trackingNumber}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span style="color:#64748b;font-size:13px;">Payment Reference</span><strong style="color:#1e293b;font-size:13px;">${data.paymentRef}</strong></div>
    </div>
    <p style="color:#64748b;font-size:13px;text-align:center;">Keep this email as your payment receipt. If you have questions, contact us at 0261404904.</p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `💳 Payment Confirmed — ${sym}${data.amount.toLocaleString()}`,
    html: emailShell(content),
  });
}

// 8. Booking Received ──────────────────────────────────────────────────────────
export async function sendBookingReceived(data: {
  customerName: string;
  customerEmail: string;
  bookingNumber: string;
  serviceName: string;
  serviceDate?: string;
  serviceTime?: string;
  total?: number;
  currency?: string;
  notes?: string;
}) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">📅</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Booking Received!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, we&apos;ve received your booking request for <strong>${data.serviceName}</strong>.</p>
    </div>
    ${statusBadge("#2563eb", "Booking Received")}
    ${trackingBox(data.bookingNumber)}
    <div style="background:#eff6ff;border-radius:14px;padding:20px;margin:20px 0;">
      <h3 style="color:#1e40af;font-size:15px;margin:0 0 12px;">📋 Booking Details</h3>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Service</td><td style="color:#1e293b;font-size:13px;font-weight:600;text-align:right;">${data.serviceName}</td></tr>
        ${data.serviceDate ? `<tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Date</td><td style="color:#1e293b;font-size:13px;font-weight:600;text-align:right;">${data.serviceDate}</td></tr>` : ""}
        ${data.serviceTime ? `<tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Time</td><td style="color:#1e293b;font-size:13px;font-weight:600;text-align:right;">${data.serviceTime}</td></tr>` : ""}
        ${data.total !== undefined ? `<tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Amount</td><td style="color:#1e293b;font-size:15px;font-weight:700;text-align:right;">${sym}${data.total.toLocaleString()}</td></tr>` : ""}
      </table>
    </div>
    ${data.notes ? `<div style="background:#f8fafc;border-radius:12px;padding:16px;margin:16px 0;"><p style="color:#64748b;font-size:12px;margin:0 0 4px;">Notes</p><p style="color:#1e293b;font-size:13px;margin:0;">${data.notes}</p></div>` : ""}
    <p style="color:#64748b;font-size:13px;">Our team will confirm your booking within 2–4 hours. We&apos;ll contact you if any changes are needed.</p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `📅 Booking Received — ${data.serviceName} (${data.bookingNumber})`,
    html: emailShell(content),
  });
}

// 9. Booking Confirmed / Slot Booked ──────────────────────────────────────────
export async function sendBookingConfirmed(data: {
  customerName: string;
  customerEmail: string;
  bookingNumber: string;
  serviceName: string;
  serviceDate?: string;
  serviceTime?: string;
  total?: number;
  currency?: string;
  instructions?: string;
}) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">✅</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Slot Booked Successfully!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your <strong>${data.serviceName}</strong> booking is confirmed!</p>
    </div>
    ${statusBadge("#059669", "Confirmed")}
    ${trackingBox(data.bookingNumber)}
    <div style="background:#f0fdf4;border:2px solid #bbf7d0;border-radius:14px;padding:24px;margin:20px 0;">
      <h3 style="color:#166534;font-size:15px;margin:0 0 12px;">📅 Your Appointment</h3>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="color:#14532d;font-size:14px;padding:8px 0;font-weight:600;">${data.serviceName}</td></tr>
        ${data.serviceDate ? `<tr><td style="color:#166534;font-size:20px;font-weight:800;padding:4px 0;">${data.serviceDate}${data.serviceTime ? ` at ${data.serviceTime}` : ""}</td></tr>` : ""}
        ${data.total !== undefined ? `<tr><td style="color:#166534;font-size:15px;font-weight:600;padding:4px 0;">Amount: ${sym}${data.total.toLocaleString()}</td></tr>` : ""}
      </table>
    </div>
    ${data.instructions ? `
    <div style="background:#fffbeb;border-radius:12px;padding:16px;margin:16px 0;">
      <h3 style="color:#92400e;font-size:14px;margin:0 0 8px;">📝 Instructions</h3>
      <p style="color:#1e293b;font-size:13px;margin:0;">${data.instructions}</p>
    </div>` : ""}
    ${ctaButton("/inbox", "View Your Inbox", BRAND_COLOR)}
    <p style="color:#64748b;font-size:13px;text-align:center;">To cancel or reschedule, contact us at least 24 hours before your appointment.</p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `✅ Slot Confirmed — ${data.serviceName} (${data.bookingNumber})`,
    html: emailShell(content),
  });
}

// 10. Trip / Travel Slot Booked ───────────────────────────────────────────────
export async function sendTripBooked(data: {
  customerName: string;
  customerEmail: string;
  bookingNumber: string;
  tripName: string;
  departureDate?: string;
  passengers?: number;
  total: number;
  currency?: string;
  includes?: string[];
}) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">✈️</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Trip Booked!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your trip to <strong>${data.tripName}</strong> is confirmed. Pack your bags!</p>
    </div>
    ${statusBadge("#0891b2", "Trip Confirmed")}
    ${trackingBox(data.bookingNumber)}
    <div style="background:linear-gradient(135deg,#0891b2,#0284c7);border-radius:14px;padding:24px;margin:20px 0;color:#fff;">
      <h3 style="margin:0 0 16px;font-size:16px;">${data.tripName}</h3>
      ${data.departureDate ? `<p style="margin:0 0 8px;font-size:14px;opacity:0.9;">🗓️ Departure: <strong>${data.departureDate}</strong></p>` : ""}
      ${data.passengers ? `<p style="margin:0 0 8px;font-size:14px;opacity:0.9;">👥 Passengers: <strong>${data.passengers}</strong></p>` : ""}
      <p style="margin:0;font-size:20px;font-weight:800;">Total: ${sym}${data.total.toLocaleString()}</p>
    </div>
    ${data.includes?.length ? `
    <div style="background:#f0f9ff;border-radius:12px;padding:20px;margin:16px 0;">
      <h3 style="color:#0369a1;font-size:14px;margin:0 0 10px;">✅ What&apos;s Included</h3>
      <ul style="margin:0;padding-left:20px;color:#0369a1;font-size:13px;line-height:2;">
        ${data.includes.map((i) => `<li>${i}</li>`).join("")}
      </ul>
    </div>` : ""}
    <p style="color:#64748b;font-size:13px;text-align:center;">Keep your booking number safe. Our travel team will contact you with more details.</p>
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `✈️ Trip Confirmed — ${data.tripName} (${data.bookingNumber})`,
    html: emailShell(content),
  });
}

// 11. Booking Completed ────────────────────────────────────────────────────────
export async function sendServiceCompleted(data: {
  customerName: string;
  customerEmail: string;
  bookingNumber: string;
  serviceName: string;
  total?: number;
  currency?: string;
}) {
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">🎉</div>
      <h1 style="color:#1e293b;font-size:26px;margin:8px 0;">Service Completed!</h1>
      <p style="color:#64748b;margin:0;">Hi ${data.customerName}, your <strong>${data.serviceName}</strong> has been completed successfully.</p>
    </div>
    ${statusBadge("#059669", "Completed")}
    ${trackingBox(data.bookingNumber)}
    <div style="background:#f0fdf4;border-radius:14px;padding:24px;margin:20px 0;text-align:center;">
      <p style="color:#166534;font-size:15px;font-weight:700;margin:0 0 8px;">Thank you for choosing Founders &amp; Footsteps!</p>
      ${data.total !== undefined ? `<p style="color:#1e293b;font-size:18px;font-weight:700;margin:0;">Amount: ${sym}${data.total.toLocaleString()}</p>` : ""}
    </div>
    <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:16px 0;">
      <p style="color:#1e293b;font-size:14px;font-weight:600;margin:0 0 8px;">We&apos;d love your feedback!</p>
      <p style="color:#64748b;font-size:13px;margin:0;">How was your experience? Reply to this email or WhatsApp 0261404904.</p>
    </div>
    ${ctaButton("/", "Book Again", ORANGE)}
  `;
  return sendEmail({
    to: data.customerEmail,
    subject: `🎉 Service Completed — ${data.serviceName} (${data.bookingNumber})`,
    html: emailShell(content),
  });
}

// 12. Admin notification (new order alert) ────────────────────────────────────
export async function sendAdminOrderAlert(data: {
  trackingNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  type: string;
  total: number;
  currency?: string;
  summary?: string;
}) {
  const adminEmail = process.env.ADMIN_EMAIL ?? "";
  const sym = currencySymbol(data.currency);
  const content = `
    <div style="background:#fef3c7;border-radius:12px;padding:16px;margin-bottom:24px;text-align:center;">
      <p style="color:#92400e;font-size:16px;font-weight:700;margin:0;">🔔 New ${data.type.toUpperCase()} from ${data.customerName}</p>
    </div>
    ${trackingBox(data.trackingNumber)}
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="color:#64748b;padding:8px 0;">Customer</td><td style="color:#1e293b;font-weight:600;text-align:right;">${data.customerName}</td></tr>
      <tr><td style="color:#64748b;padding:8px 0;">Email</td><td style="color:#1e293b;text-align:right;">${data.customerEmail}</td></tr>
      ${data.customerPhone ? `<tr><td style="color:#64748b;padding:8px 0;">Phone</td><td style="color:#1e293b;text-align:right;">${data.customerPhone}</td></tr>` : ""}
      <tr><td style="color:#64748b;padding:8px 0;">Type</td><td style="color:#1e293b;font-weight:600;text-align:right;text-transform:capitalize;">${data.type}</td></tr>
      <tr><td style="color:#64748b;padding:8px 0;">Summary</td><td style="color:#1e293b;text-align:right;">${data.summary ?? "—"}</td></tr>
      <tr style="border-top:2px solid #e2e8f0;"><td style="color:#1e293b;font-weight:700;padding:10px 0;">Total</td><td style="color:#059669;font-size:20px;font-weight:900;text-align:right;">${sym}${data.total.toLocaleString()}</td></tr>
    </table>
    ${ctaButton("/admin/bookings", "View in Admin →", BRAND_COLOR)}
  `;
  return sendEmail({
    to: adminEmail,
    subject: `🔔 New ${data.type} — ${data.trackingNumber} — ${sym}${data.total.toLocaleString()}`,
    html: emailShell(content),
  });
}

// ── Legacy helpers (kept for backward compat) ─────────────────────────────────
export function bookingEmailHtml(opts: {
  name: string;
  summary: string;
  total?: number;
  reference?: string;
}): string {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#f8fafc">
    <div style="background:#0f172a;border-radius:16px 16px 0 0;padding:24px 28px;">
      <p style="color:#fbbf24;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 6px;">Founders &amp; Footsteps</p>
      <h1 style="color:#fff;font-size:22px;margin:0;">Booking confirmed</h1>
    </div>
    <div style="background:#fff;border-radius:0 0 16px 16px;padding:28px;border:1px solid #e2e8f0;border-top:none;">
      <p style="color:#0f172a;font-size:15px;">Hi ${opts.name || "there"},</p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">Thank you — we&apos;ve received your request:</p>
      <div style="background:#f1f5f9;border-radius:10px;padding:16px 18px;margin:16px 0;">
        <p style="margin:0;color:#0f172a;font-size:14px;">${opts.summary}</p>
        ${opts.total ? `<p style="margin:8px 0 0;color:#2563eb;font-size:18px;font-weight:700;">GH₵${opts.total.toLocaleString()}</p>` : ""}
      </div>
      ${opts.reference ? `<p style="color:#64748b;font-size:12px;">Reference: ${opts.reference}</p>` : ""}
      <p style="color:#334155;font-size:14px;line-height:1.6;">Our team will be in touch shortly. Call us on <a href="tel:0261404904" style="color:#2563eb;">0261404904</a>.</p>
    </div>
  </div>`;
}
