import { createHmac, timingSafeEqual } from "node:crypto";
import { finalizeMarketplacePayment, markMarketplaceRefunded, verifyPaystackReference } from "@/lib/marketplaceOrders";

export const dynamic = "force-dynamic";

function validSignature(rawBody: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return Response.json({ ok: false, error: "Webhook is not configured." }, { status: 503 });
  const signature = request.headers.get("x-paystack-signature") || "";
  const rawBody = await request.text();
  if (!signature || !validSignature(rawBody, signature, secret)) {
    return Response.json({ ok: false, error: "Invalid webhook signature." }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      data?: { reference?: string; transaction?: { reference?: string } };
    };
    if (event.event === "charge.success" && event.data?.reference) {
      // Re-verify directly with Paystack; never trust the webhook payload alone.
      const transaction = await verifyPaystackReference(event.data.reference);
      if (transaction.status !== "success") throw new Error("Paystack verification did not return success.");
      await finalizeMarketplacePayment(event.data.reference, transaction);
      return Response.json({ ok: true, received: true });
    }

    if (event.event === "refund.processed") {
      const reference = event.data?.transaction?.reference || event.data?.reference;
      if (!reference) return Response.json({ ok: true, received: true, ignored: true });
      await markMarketplaceRefunded(reference);
      return Response.json({ ok: true, received: true });
    }

    return Response.json({ ok: true, received: true, ignored: true });
  } catch (error) {
    console.error("[PAYSTACK WEBHOOK] Processing failed:", error instanceof Error ? error.message : "unknown error");
    // A 5xx response asks Paystack to retry transient reconciliation failures.
    return Response.json({ ok: false, error: "Webhook processing failed." }, { status: 500 });
  }
}
