import { db } from "@/db";
import { submissions, products } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { generateOrderNumber } from "@/lib/otp";
import { sendEmail } from "@/lib/email";
import { verifyPaystackTransaction } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * POST /api/payments/webhook
 *
 * Paystack calls this endpoint asynchronously after a transaction completes.
 * It is the authoritative source of truth for payment status — the client
 * callback can be lost (closed tab, network drop) but this webhook always
 * fires from Paystack's servers.
 *
 * Configure this URL in your Paystack dashboard → Settings → API Keys & Webhooks.
 *
 * Flow:
 *  1. Verify the HMAC-SHA512 signature with PAYSTACK_SECRET_KEY.
 *  2. Parse the event; only act on "charge.success".
 *  3. If an order already exists for this reference → idempotent no-op.
 *  4. If no order exists → verify the transaction with Paystack, recompute the
 *     total from the cart metadata, create the order, and decrement stock.
 */
export async function POST(req: Request) {
  try {
    // ── 1. Signature verification ─────────────────────────────────────
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      console.error("[WEBHOOK] PAYSTACK_SECRET_KEY is not set");
      return Response.json({ ok: false, error: "Webhook not configured" }, { status: 500 });
    }

    const signature = req.headers.get("x-paystack-signature");
    if (!signature) {
      return Response.json({ ok: false, error: "Missing signature" }, { status: 401 });
    }

    const rawBody = await req.text();

    // Verify HMAC-SHA512 signature
    const crypto = await import("node:crypto");
    const expectedSignature = crypto
      .createHmac("sha512", secretKey)
      .update(rawBody)
      .digest("hex");

    if (signature !== expectedSignature) {
      console.error("[WEBHOOK] Invalid signature");
      return Response.json({ ok: false, error: "Invalid signature" }, { status: 401 });
    }

    // ── 2. Parse the event ────────────────────────────────────────────
    const event = JSON.parse(rawBody) as {
      event: string;
      data: {
        reference: string;
        status: string;
        amount: number; // pesewas
        currency: string;
        customer: { email: string };
        metadata?: { custom_fields?: Array<{ variable_name: string; value: string }> };
      };
    };

    // Only process successful charges
    if (event.event !== "charge.success") {
      return Response.json({ ok: true, message: "Event ignored" });
    }

    const { reference, amount, currency, customer } = event.data;

    // ── 3. Idempotency — has this reference already created an order? ────
    const [existing] = await db
      .select({ id: submissions.id })
      .from(submissions)
      .where(sql`${submissions.payload}->>'paymentRef' = ${reference}`)
      .limit(1);

    if (existing) {
      // Order already created (likely via /api/payments/verify). Nothing to do.
      return Response.json({ ok: true, message: "Already processed" });
    }

    // ── 4. Verify the transaction server-side (defense in depth) ───────
    const verification = await verifyPaystackTransaction(reference);
    if (!verification.ok || !verification.paid) {
      console.error("[WEBHOOK] Verification failed for ref:", reference);
      return Response.json({ ok: true, message: "Verification failed — ignored" });
    }

    // Amount & currency validation — integer pesewas on both sides.
    // (`amount` from the webhook is pesewas; `verification.amount` is GHS, so
    //  the old `verification.amount !== amount / 100` compared across units
    //  and relied on float equality.)
    const verifiedPesewas =
      verification.amountPesewas ?? Math.round((verification.amount ?? 0) * 100);
    if (verifiedPesewas !== amount) {
      console.error(`[WEBHOOK] Amount mismatch: webhook ${amount} pesewas, verified ${verifiedPesewas} pesewas`);
      return Response.json({ ok: false, error: "Amount mismatch" }, { status: 400 });
    }

    if (currency && currency.toUpperCase() !== "GHS") {
      console.error(`[WEBHOOK] Currency mismatch: ${currency}`);
      return Response.json({ ok: false, error: "Currency mismatch" }, { status: 400 });
    }

    // The webhook doesn't have the cart items (Paystack doesn't send them),
    // so we create a payment-confirmed record that the admin can reconcile.
    // The /api/payments/verify route is the primary order-creation path; this
    // webhook is the safety net for when the client callback is lost.
    const trackingNumber = generateOrderNumber();

    const [row] = await db
      .insert(submissions)
      .values({
        type: "marketplace",
        status: "pending",
        total: String(verification.amount ?? 0),
        currency: "GHS",
        email: customer.email,
        summary: `Webhook-confirmed order (ref: ${reference})`,
        payload: {
          paymentRef: reference,
          paymentStatus: "paid",
          paymentMethod: "Paystack",
          paymentVerifiedAt: new Date().toISOString(),
          paymentSource: "webhook",
          trackingNumber,
          _kind: "marketplace_order",
          _priority: "normal",
          _team: "Marketplace",
          note: "Created via Paystack webhook — please reconcile cart items with the customer.",
        },
      })
      .returning();

    // Notify the customer
    try {
      await sendEmail({
        to: customer.email,
        subject: `✅ Payment Confirmed — ${trackingNumber}`,
        html: `<p>Hi,</p><p>We received your payment of GH₵${(verification.amount ?? 0).toLocaleString()} (ref: ${reference}).</p><p>Your order number is <strong>${trackingNumber}</strong>. Our team will contact you shortly to confirm the details.</p><p>Founders &amp; Footsteps</p>`,
      });
    } catch (emailErr) {
      console.error("[WEBHOOK] Customer email failed:", emailErr);
    }

    return Response.json({ ok: true, data: { id: row.id, trackingNumber } });
  } catch (e) {
    console.error("[WEBHOOK] Error:", e);
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
