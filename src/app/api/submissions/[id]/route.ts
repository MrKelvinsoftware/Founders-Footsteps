import { db } from "@/db";
import { submissions, orderStatusEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { sendStatusUpdate } from "@/lib/email";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

type Params = { params: Promise<{ id: string }> };

const ORDER_STATUSES = ["pending", "payment_review", "reviewed", "accepted", "processing", "shipped", "at_pickup", "out_for_delivery", "delivered", "completed", "rejected", "cancelled", "refund_pending", "refunded"] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

const TRANSITIONS: Record<string, string[]> = {
  pending: ["reviewed", "accepted", "processing", "rejected", "cancelled"],
  payment_review: ["pending", "rejected"],
  reviewed: ["accepted", "processing", "rejected", "cancelled"],
  accepted: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "at_pickup", "out_for_delivery", "delivered", "completed", "cancelled"],
  shipped: ["at_pickup", "out_for_delivery", "delivered"],
  at_pickup: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  completed: [], delivered: [], rejected: [], cancelled: [], refund_pending: ["refunded"], refunded: [],
};

function clean(value: unknown, max: number): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;
}

export async function PATCH(req: Request, { params }: Params) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  try {
    const { id } = await params;
    const body = await req.json() as Record<string, unknown>;
    const status = body.status as OrderStatus;
    if (!ORDER_STATUSES.includes(status)) return Response.json({ ok: false, error: "A valid order status is required." }, { status: 400 });

    const updated = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(submissions).where(eq(submissions.id, id)).limit(1).for("update");
      if (!current) return { error: "Submission not found.", status: 404 as const };
      if (current.status === status) return { current, unchanged: true };
      if (!(TRANSITIONS[current.status] ?? []).includes(status)) {
        return { error: `Status cannot move from ${current.status} to ${status}.`, status: 409 as const };
      }

      const payload = (current.payload as Record<string, unknown>) ?? {};
      const isMarketplace = current.type === "marketplace" || payload.kind === "marketplace_order";
      const paymentStatus = String(payload.paymentStatus || "");
      if (isMarketplace && paymentStatus === "paid" && status === "cancelled") {
        return { error: "This order has been paid. Start a Paystack refund first; stock is restored only after Paystack confirms the refund.", status: 409 as const };
      }
      if (isMarketplace && status === "refunded") {
        return { error: "Refund status is controlled by Paystack refund confirmation.", status: 409 as const };
      }

      const nextPayload = {
        ...payload,
        ...(clean(body.driverName, 100) ? { driverName: clean(body.driverName, 100) } : {}),
        ...(clean(body.driverPhone, 30) ? { driverPhone: clean(body.driverPhone, 30) } : {}),
        ...(clean(body.pickupLocation, 240) ? { pickupLocation: clean(body.pickupLocation, 240) } : {}),
        ...(clean(body.pickupCode, 40) ? { pickupCode: clean(body.pickupCode, 40) } : {}),
        ...(clean(body.estimatedDelivery, 120) ? { estimatedDelivery: clean(body.estimatedDelivery, 120) } : {}),
        ...(clean(body.instructions, 500) ? { instructions: clean(body.instructions, 500) } : {}),
      };

      const [saved] = await tx.update(submissions).set({ status, payload: nextPayload, updatedAt: new Date() })
        .where(eq(submissions.id, id)).returning();
      await tx.insert(orderStatusEvents).values({
        submissionId: id,
        fromStatus: current.status,
        toStatus: status,
        note: clean(body.instructions, 500) || null,
        changedBy: admin.id,
        isCustomerVisible: true,
      });
      return { current: saved, previousStatus: current.status };
    });

    if ("error" in updated) return Response.json({ ok: false, error: updated.error }, { status: updated.status });
    if (updated.unchanged) return Response.json({ ok: true, unchanged: true, message: "Status was already set." });

    const current = updated.current;
    const payload = (current.payload as Record<string, unknown>) ?? {};
    if (current.email) {
      const trackingNumber = String(payload.trackingNumber || current.id.slice(0, 8).toUpperCase());
      const name = `${current.firstName || ""} ${current.lastName || ""}`.trim() || "Customer";
      const message = clean(body.instructions, 500) || `Your ${current.type.replace(/-/g, " ")} request is now ${status.replace(/_/g, " ")}.`;
      await sendStatusUpdate({ to: current.email, name, ref: trackingNumber, status, message, type: current.type === "marketplace" ? "order" : "booking" }).catch((error) => {
        console.error("[ORDER STATUS EMAIL] Failed:", error instanceof Error ? error.message : "unknown error");
      });
    }
    return Response.json({ ok: true, status: current.status, message: "Status updated and recorded." });
  } catch (error) {
    console.error("[SUBMISSION] PATCH failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not update this record." }, { status: 503 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  if (!isSameOriginRequest(_req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  const [current] = await db.select({ id: submissions.id, type: submissions.type }).from(submissions).where(eq(submissions.id, id)).limit(1);
  if (!current) return Response.json({ ok: false, error: "Submission not found." }, { status: 404 });
  return Response.json({ ok: false, error: "Order and enquiry records are retained for audit and customer support. Update the status instead of deleting the record." }, { status: 409 });
}
