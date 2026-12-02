import { db } from "@/db";
import { submissions, products, services } from "@/db/schema";
import { desc, eq, and, sql } from "drizzle-orm";
import { generateOrderNumber, generateBookingNumber } from "@/lib/otp";
import { classifySubmission, generateSummary } from "@/lib/intelligence";
import { sendOtpEmail, sendEmail } from "@/lib/email";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const status = url.searchParams.get("status");
    const kind = url.searchParams.get("kind"); // marketplace_order | service_booking | etc.

    const conditions = [];
    if (type) conditions.push(eq(submissions.type, type));
    if (status) conditions.push(eq(submissions.status, status));
    // Filter by kind stored in payload metadata
    if (kind) conditions.push(sql`${submissions.payload}->>'_kind' = ${kind}`);

    // ── Server-side authorization ──────────────────────────────────────────
    // This endpoint previously returned up to 500 rows of customer PII
    // (names, emails, phones, order totals) to ANY unauthenticated visitor,
    // and the account page filtered them client-side — so every other
    // customer's orders were already sitting in the browser.
    //
    // Now: authentication is required, and non-admins only ever receive their
    // own rows. `mine=1` forces own-only even for admins, so an admin viewing
    // their own account page still sees only their own orders.
    const session = await getSessionUser();
    if (!session) {
      return Response.json({ ok: false, error: "Authentication required" }, { status: 401 });
    }
    const isAdmin = session.role === "admin" || session.role === "staff";
    const mine = url.searchParams.get("mine") === "1";
    if (mine || !isAdmin) {
      conditions.push(sql`lower(${submissions.email}) = lower(${session.email})`);
    }

    const rows = await db
      .select()
      .from(submissions)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(submissions.createdAt))
      .limit(500);

    const data = rows.map((r) => ({
      id: r.id,
      type: r.type,
      status: r.status,
      kind: (r.payload as Record<string, unknown>)?._kind ?? r.type,
      total: r.total ? parseFloat(String(r.total)) : undefined,
      currency: r.currency,
      customer: r.firstName
        ? { firstName: r.firstName, lastName: r.lastName, email: r.email, phone: r.phone }
        : undefined,
      summary: r.summary,
      payload: r.payload || {},
      createdAt: r.createdAt.toISOString(),
    }));

    return Response.json({ ok: true, data });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, total, currency, customer, summary: rawSummary, payload } = body;

    if (!type) return Response.json({ ok: false, error: "type is required" }, { status: 400 });

    // ── Intelligence classification ────────────────────────────────────
    const classification = classifySubmission(type, payload ?? {}, total);
    const isOrder = classification.kind === "marketplace_order";
    const trackingNumber = isOrder ? generateOrderNumber() : generateBookingNumber();
    const summary = rawSummary || generateSummary(type, payload ?? {}, total);

    // ── Stock / slot management ────────────────────────────────────────
    if (isOrder && payload?.items) {
      const items = payload.items as Array<{ productId: string; quantity: number; name?: string }>;
      for (const item of items) {
        if (!item.productId) continue;
        const [product] = await db.select({ stock: products.stock, name: products.name }).from(products).where(eq(products.id, item.productId)).limit(1);
        if (product && (product.stock || 0) < item.quantity) {
          return Response.json({ ok: false, error: `Insufficient stock for ${product.name}. Available: ${product.stock ?? 0}` }, { status: 400 });
        }
      }
      for (const item of items) {
        if (!item.productId) continue;
        await db.update(products).set({ stock: sql`GREATEST(0, ${products.stock} - ${item.quantity})`, updatedAt: new Date() }).where(eq(products.id, item.productId));
      }
    }

    if (!isOrder && payload?.serviceId) {
      const [service] = await db.select({ availableSlots: services.availableSlots, name: services.name }).from(services).where(eq(services.id, payload.serviceId)).limit(1);
      if (service && (service.availableSlots || 0) < 1) {
        return Response.json({ ok: false, error: `No slots available for ${service.name}.` }, { status: 400 });
      }
      await db.update(services).set({ availableSlots: sql`GREATEST(0, ${services.availableSlots} - 1)`, updatedAt: new Date() }).where(eq(services.id, payload.serviceId));
    }

    // ── Create submission ──────────────────────────────────────────────
    const [row] = await db.insert(submissions).values({
      type,
      total: total ? String(total) : undefined,
      currency: currency || "GHS",
      firstName: customer?.firstName,
      lastName: customer?.lastName,
      email: customer?.email,
      phone: customer?.phone,
      summary,
      payload: {
        ...payload,
        trackingNumber,
        _kind: classification.kind,
        _priority: classification.priority,
        _team: classification.assignedTeam,
      },
    }).returning();

    // ── Send customer notification ────────────────────────────────────
    if (customer?.email) {
      const customerName = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "Customer";
      const sym = currency === "USD" ? "$" : "GH₵";

      const emailHtml = buildConfirmationEmail(
        classification.kind,
        customerName,
        trackingNumber,
        summary,
        total,
        sym,
        classification.estimatedResponseHours
      );

      await sendEmail({
        to: customer.email,
        subject: isOrder
          ? `✅ Order Confirmed — ${trackingNumber}`
          : `📋 Booking Received — ${trackingNumber}`,
        html: emailHtml,
      }).catch((err) => console.error("[SUBMISSION] Customer email failed:", err));
    }

    return Response.json({
      ok: true,
      data: {
        id: row.id,
        type: row.type,
        kind: classification.kind,
        priority: classification.priority,
        status: row.status,
        trackingNumber,
        summary,
        total: row.total ? parseFloat(String(row.total)) : undefined,
        currency: row.currency,
        customer: row.firstName ? { firstName: row.firstName, lastName: row.lastName, email: row.email, phone: row.phone } : undefined,
        payload: row.payload || {},
        createdAt: row.createdAt.toISOString(),
      },
    });
  } catch (e) {
    console.error("[SUBMISSION] Error:", e);
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
  }
}

function buildConfirmationEmail(
  kind: string,
  name: string,
  ref: string,
  summary: string,
  total: number | undefined,
  sym: string,
  responseHours: number
): string {
  const isOrder = kind === "marketplace_order";
  const icon = isOrder ? "🛍️" : kind.includes("travel") ? "✈️" : kind.includes("property") ? "🏠" : kind.includes("car") ? "🚗" : "📋";
  const heading = isOrder ? "Order Confirmed!" : "Booking Received!";
  const subheading = isOrder
    ? "Your order is being processed and will be delivered soon."
    : `Our team will respond within ${responseHours} hours.`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:560px;margin:32px auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
  <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:28px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:700;">Founders &amp; Footsteps</span>
  </div>
  <div style="padding:32px;">
    <div style="text-align:center;font-size:48px;margin-bottom:16px;">${icon}</div>
    <h2 style="color:#1e293b;font-size:24px;font-weight:700;text-align:center;margin:0 0 8px;">${heading}</h2>
    <p style="color:#64748b;font-size:14px;text-align:center;margin:0 0 24px;">Hi ${name}, ${subheading}</p>
    <div style="background:#f8fafc;border:2px solid #e2e8f0;border-radius:14px;padding:20px;margin:0 0 20px;">
      <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;">Reference Number</p>
      <p style="color:#1e293b;font-size:24px;font-weight:900;letter-spacing:3px;margin:0;font-family:monospace;">${ref}</p>
    </div>
    <table style="width:100%;font-size:14px;border-collapse:collapse;">
      <tr><td style="color:#64748b;padding:6px 0;">Summary</td><td style="color:#1e293b;text-align:right;font-weight:600;">${summary}</td></tr>
      ${total ? `<tr style="border-top:1px solid #f1f5f9;"><td style="color:#1e293b;padding:10px 0;font-weight:700;font-size:16px;">Total</td><td style="color:#2563eb;text-align:right;font-weight:900;font-size:18px;">${sym}${total.toLocaleString()}</td></tr>` : ""}
    </table>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:20px 0 0;">Keep this reference number for tracking your ${isOrder ? "order" : "booking"}.</p>
  </div>
  <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px;text-align:center;">
    <p style="color:#94a3b8;font-size:11px;margin:0;">Questions? Call <a href="tel:+233261404904" style="color:#2563eb;">0261404904</a> or WhatsApp <a href="https://wa.me/233257664762" style="color:#2563eb;">0257664762</a></p>
    <p style="color:#cbd5e1;font-size:10px;margin:6px 0 0;">&copy; ${new Date().getFullYear()} Founders &amp; Footsteps &middot; Accra, Ghana</p>
  </div>
</div></body></html>`;
}
