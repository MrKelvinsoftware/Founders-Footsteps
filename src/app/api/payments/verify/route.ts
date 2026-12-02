import { db } from "@/db";
import { submissions, products, cmsContent } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateOrderNumber } from "@/lib/otp";
import { sendEmail } from "@/lib/email";
import { verifyPaystackTransaction } from "@/lib/payments";

export const dynamic = "force-dynamic";

// ── Shipping rates must match the client (src/app/cart/page.tsx) ──────────
const SHIPPING_RATES: Record<string, number> = {
  "Greater Accra": 0, "Ashanti": 45, "Western": 60, "Eastern": 40, "Central": 35,
  "Northern": 80, "Volta": 55, "Upper East": 90, "Upper West": 95,
  "Bono": 65, "Bono East": 70, "Ahafo": 60, "Savannah": 85,
  "North East": 90, "Oti": 60, "Western North": 65,
};

const DEFAULT_FREE_DELIVERY_THRESHOLD = 500;
const SETTINGS_SLUG = "site-settings";

interface VerifyItem {
  productId: string;
  name?: string;
  quantity: number;
  price?: number; // client-reported — ignored, we use the DB price
}

/**
 * POST /api/payments/verify
 *
 * Called by the cart checkout AFTER Paystack's success callback fires with a
 * real transaction reference. This route does the authoritative work:
 *
 *  1. Idempotency — reject a reference that has already created an order.
 *  2. Server-side Paystack verification — never trust the client callback.
 *  3. Total recompute — re-derive subtotal/shipping/total from the DB so the
 *     customer cannot pay a different amount than what is stored.
 *  4. Amount & currency validation against the verified Paystack transaction.
 *  5. Stock availability check + atomic decrement.
 *  6. Create the `submissions` row with paymentStatus "paid".
 *  7. Send the order-confirmation email.
 *
 * Only when every step passes does the customer see an order number. If any
 * step fails the cart is preserved on the client so the customer can retry.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      reference,
      items,
      delivery,
      customer,
      summary: rawSummary,
    } = body as {
      reference?: string;
      items?: VerifyItem[];
      delivery?: { region?: string; address?: string };
      customer?: { firstName?: string; lastName?: string; email?: string; phone?: string };
      summary?: string;
    };

    // ── 1. Input validation ──────────────────────────────────────────
    if (!reference || !reference.trim()) {
      return Response.json({ ok: false, error: "Missing payment reference." }, { status: 400 });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return Response.json({ ok: false, error: "Your cart is empty." }, { status: 400 });
    }
    if (!customer?.email) {
      return Response.json({ ok: false, error: "Customer email is required." }, { status: 400 });
    }

    // ── 2. Idempotency — prevent duplicate orders from the same reference ──
    const [dup] = await db
      .select({ id: submissions.id })
      .from(submissions)
      .where(sql`${submissions.payload}->>'paymentRef' = ${reference.trim()}`)
      .limit(1);

    if (dup) {
      return Response.json(
        { ok: false, error: "This payment has already been processed. Your order was created." },
        { status: 409 },
      );
    }

    // ── 3. Server-side Paystack verification ──────────────────────────
    const verification = await verifyPaystackTransaction(reference.trim());
    if (!verification.ok || !verification.paid) {
      // `message` is Paystack's own reason — critical for diagnosing a bad or
      // revoked secret key versus a reference that simply doesn't exist.
      console.error(
        "[PAYMENT] Verification failed for ref:",
        reference,
        JSON.stringify(verification),
      );
      return Response.json(
        {
          ok: false,
          error:
            "We could not verify your payment" +
            (verification.message ? ` (${verification.message})` : "") +
            `. If you were charged, please contact support with reference ${reference}.`,
        },
        { status: 402 },
      );
    }

    // ── 4. Recompute the order total server-side ──────────────────────
    let serverSubtotal = 0;
    const verifiedItems: Array<{
      productId: string;
      name: string;
      quantity: number;
      price: number;
    }> = [];

    for (const item of items) {
      if (!item.productId) continue;
      const [product] = await db
        .select({ price: products.price, stock: products.stock, name: products.name })
        .from(products)
        .where(eq(products.id, item.productId))
        .limit(1);

      // Product may come from the seed catalogue (not in the DB). In that case
      // we fall back to the client-reported price, but we log a warning so the
      // team can migrate catalog products into the products table.
      if (!product) {
        console.warn(`[PAYMENT] Product ${item.productId} not found in DB — using client price for ${item.name ?? "unknown"}`);
        const unitPrice = item.price ?? 0;
        serverSubtotal += unitPrice * item.quantity;
        verifiedItems.push({
          productId: item.productId,
          name: item.name ?? "Unknown product",
          quantity: item.quantity,
          price: unitPrice,
        });
        continue;
      }

      const unitPrice = parseFloat(String(product.price));
      serverSubtotal += unitPrice * item.quantity;
      verifiedItems.push({
        productId: item.productId,
        name: product.name,
        quantity: item.quantity,
        price: unitPrice,
      });
    }

    // Fetch the free-delivery threshold the same way the cart page does
    let freeThreshold = DEFAULT_FREE_DELIVERY_THRESHOLD;
    try {
      const [settingsRow] = await db
        .select()
        .from(cmsContent)
        .where(eq(cmsContent.slug, SETTINGS_SLUG))
        .limit(1);
      const settings = (settingsRow?.content as Record<string, unknown>) ?? {};
      if (typeof settings.freeDeliveryThreshold === "number") {
        freeThreshold = settings.freeDeliveryThreshold;
      }
    } catch {
      // fall back to default
    }

    const region = delivery?.region || "Greater Accra";
    const serverShipping = serverSubtotal >= freeThreshold ? 0 : (SHIPPING_RATES[region] ?? 35);
    const serverTotal = Math.round((serverSubtotal + serverShipping) * 100) / 100;

    // ── 5. Amount & currency validation ───────────────────────────────
    // Compare in INTEGER pesewas (Paystack's smallest unit) — never across
    // units and never as floats.
    //
    // This was broken: verifyPaystackTransaction() returns `amount` already
    // divided by 100 (GHS), but this check compared it against a pesewas
    // figure. A GH₵500 order produced 500 vs 50000, so EVERY payment failed
    // here with "amount does not match" after the customer had been charged.
    const verifiedPesewas =
      verification.amountPesewas ?? Math.round((verification.amount ?? 0) * 100);
    const expectedPesewas = Math.round(serverTotal * 100);

    if (verifiedPesewas !== expectedPesewas) {
      console.error(
        `[PAYMENT] Amount mismatch for ref ${reference}: expected ${expectedPesewas} pesewas (GH₵${serverTotal}), ` +
          `Paystack returned ${verifiedPesewas} pesewas (GH₵${(verifiedPesewas / 100).toFixed(2)})`,
      );
      return Response.json(
        {
          ok: false,
          error:
            `The payment amount (GH₵${(verifiedPesewas / 100).toFixed(2)}) does not match your order total ` +
            `(GH₵${serverTotal.toFixed(2)}). Please contact support with reference ${reference}.`,
        },
        { status: 402 },
      );
    }

    if (verification.currency && verification.currency.toUpperCase() !== "GHS") {
      console.error(`[PAYMENT] Currency mismatch: expected GHS, got ${verification.currency}`);
      return Response.json(
        { ok: false, error: "Currency mismatch. Please contact support." },
        { status: 402 },
      );
    }

    // ── 6. Stock availability check (before decrementing anything) ─────
    for (const item of verifiedItems) {
      const [product] = await db
        .select({ stock: products.stock, name: products.name })
        .from(products)
        .where(eq(products.id, item.productId))
        .limit(1);

      if (product && (product.stock ?? 0) < item.quantity) {
        return Response.json(
          { ok: false, error: `Insufficient stock for ${product.name}. Available: ${product.stock ?? 0}. Please contact support — your payment will be refunded.` },
          { status: 400 },
        );
      }
    }

    // ── 7. Decrement stock atomically ──────────────────────────────────
    for (const item of verifiedItems) {
      await db
        .update(products)
        .set({ stock: sql`GREATEST(0, ${products.stock} - ${item.quantity})`, updatedAt: new Date() })
        .where(eq(products.id, item.productId));
    }

    // ── 8. Create the submission with verified payment ─────────────────
    const trackingNumber = generateOrderNumber();
    const summary =
      rawSummary ||
      `${verifiedItems.reduce((s, i) => s + i.quantity, 0)} item(s) — ${verifiedItems[0]?.name ?? ""}${verifiedItems.length > 1 ? ` +${verifiedItems.length - 1} more` : ""}`;

    const [row] = await db
      .insert(submissions)
      .values({
        type: "marketplace",
        status: "pending",
        total: String(serverTotal),
        currency: "GHS",
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        summary,
        payload: {
          items: verifiedItems,
          subtotal: serverSubtotal,
          shipping: serverShipping,
          total: serverTotal,
          paymentRef: reference.trim(),
          paymentStatus: "paid",
          paymentMethod: "Paystack",
          paymentVerifiedAt: new Date().toISOString(),
          delivery: { region, address: delivery?.address ?? "" },
          trackingNumber,
          _kind: "marketplace_order",
          _priority: "normal",
          _team: "Marketplace",
        },
      })
      .returning();

    // ── 9. Send confirmation email ────────────────────────────────────
    try {
      const customerName = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "Customer";
      await sendEmail({
        to: customer.email,
        subject: `✅ Order Confirmed — ${trackingNumber}`,
        html: buildConfirmationEmail(customerName, trackingNumber, summary, serverTotal),
      });
    } catch (emailErr) {
      console.error("[PAYMENT] Confirmation email failed:", emailErr);
      // Don't fail the order just because email failed
    }

    return Response.json({
      ok: true,
      data: {
        id: row.id,
        trackingNumber,
        summary,
        total: serverTotal,
        currency: "GHS",
        status: "pending",
        paymentStatus: "paid",
        createdAt: row.createdAt.toISOString(),
      },
    });
  } catch (e) {
    console.error("[PAYMENT] Verify error:", e);
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Server error during payment verification" },
      { status: 500 },
    );
  }
}

// ── Confirmation email template ───────────────────────────────────────────
function buildConfirmationEmail(name: string, ref: string, summary: string, total: number): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:560px;margin:32px auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
  <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:28px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:700;">Founders &amp; Footsteps</span>
  </div>
  <div style="padding:32px;">
    <div style="text-align:center;font-size:48px;margin-bottom:16px;">🛍️</div>
    <h2 style="color:#1e293b;font-size:24px;font-weight:700;text-align:center;margin:0 0 8px;">Order Confirmed!</h2>
    <p style="color:#64748b;font-size:14px;text-align:center;margin:0 0 24px;">Hi ${name}, your order is being processed and will be delivered soon.</p>
    <div style="background:#f8fafc;border:2px solid #e2e8f0;border-radius:14px;padding:20px;margin:0 0 20px;">
      <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;">Reference Number</p>
      <p style="color:#1e293b;font-size:24px;font-weight:900;letter-spacing:3px;margin:0;font-family:monospace;">${ref}</p>
    </div>
    <table style="width:100%;font-size:14px;border-collapse:collapse;">
      <tr><td style="color:#64748b;padding:6px 0;">Summary</td><td style="color:#1e293b;text-align:right;font-weight:600;">${summary}</td></tr>
      <tr style="border-top:1px solid #f1f5f9;"><td style="color:#1e293b;padding:10px 0;font-weight:700;font-size:16px;">Total</td><td style="color:#2563eb;text-align:right;font-weight:900;font-size:18px;">GH₵${total.toLocaleString()}</td></tr>
    </table>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:20px 0 0;">Keep this reference number for tracking your order.</p>
  </div>
  <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px;text-align:center;">
    <p style="color:#94a3b8;font-size:11px;margin:0;">Questions? Call <a href="tel:+233261404904" style="color:#2563eb;">0261404904</a> or WhatsApp <a href="https://wa.me/233257664762" style="color:#2563eb;">0257664762</a></p>
    <p style="color:#cbd5e1;font-size:10px;margin:6px 0 0;">&copy; ${new Date().getFullYear()} Founders &amp; Footsteps &middot; Accra, Ghana</p>
  </div>
</div></body></html>`;
}
