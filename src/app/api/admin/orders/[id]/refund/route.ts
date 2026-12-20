import { db } from "@/db";
import { submissions, payments, orderStatusEvents } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { markMarketplaceRefunded } from "@/lib/marketplaceOrders";
import { sendStatusUpdate } from "@/lib/email";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  try {
    const { id } = await params;
    const [order] = await db.select().from(submissions).where(eq(submissions.id, id)).limit(1);
    if (!order || order.type !== "marketplace") return Response.json({ ok: false, error: "Marketplace order not found." }, { status: 404 });
    const payload = (order.payload as Record<string, unknown>) ?? {};
    const reference = typeof payload.paymentReference === "string" ? payload.paymentReference : "";
    if (!reference) return Response.json({ ok: false, error: "This order has no verified payment reference." }, { status: 409 });
    const [payment] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
    if (!payment) return Response.json({ ok: false, error: "Payment record not found." }, { status: 404 });
    if (payment.status === "refunded") return Response.json({ ok: true, alreadyRefunded: true });
    if (payment.status === "refund_pending") return Response.json({ ok: true, alreadyPending: true, message: "Refund is already being processed." });
    if (payment.status !== "success") return Response.json({ ok: false, error: "Only successfully paid orders can be refunded." }, { status: 409 });

    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return Response.json({ ok: false, error: "Paystack refunds are not configured." }, { status: 503 });
    const response = await fetch("https://api.paystack.co/refund", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ transaction: reference }),
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json() as { status?: boolean; message?: string; data?: { status?: string; id?: number } };
    if (!response.ok || !result.status) return Response.json({ ok: false, error: result.message || "Paystack could not start the refund." }, { status: 502 });

    const refundStatus = result.data?.status || "pending";
    await db.transaction(async (tx) => {
      await tx.update(payments).set({ status: refundStatus === "processed" ? "refunded" : "refund_pending", gatewayResponse: { refundId: result.data?.id ?? null, refundStatus }, updatedAt: new Date() }).where(eq(payments.reference, reference));
      await tx.update(submissions).set({ status: refundStatus === "processed" ? "refunded" : "refund_pending", updatedAt: new Date() }).where(eq(submissions.id, id));
      await tx.insert(orderStatusEvents).values({ submissionId: id, fromStatus: order.status, toStatus: refundStatus === "processed" ? "refunded" : "refund_pending", note: "Admin initiated a refund through Paystack.", changedBy: admin.id, isCustomerVisible: true });
    });

    if (refundStatus === "processed") await markMarketplaceRefunded(reference);
    if (order.email) await sendStatusUpdate({ to: order.email, name: `${order.firstName || ""} ${order.lastName || ""}`.trim() || "Customer", ref: String(payload.trackingNumber || reference), status: refundStatus === "processed" ? "refunded" : "refund_pending", message: refundStatus === "processed" ? "Your refund has been processed." : "Your refund request has been sent to Paystack and is being processed.", type: "order" }).catch(() => undefined);

    return Response.json({ ok: true, status: refundStatus === "processed" ? "refunded" : "refund_pending" });
  } catch (error) {
    console.error("[ADMIN REFUND] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not start the refund." }, { status: 503 });
  }
}
