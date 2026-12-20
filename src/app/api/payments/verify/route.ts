import { getSessionUser } from "@/lib/session";
import { db } from "@/db";
import { marketplaceReservations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPaystackReference, finalizeMarketplacePayment } from "@/lib/marketplaceOrders";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return originFailure();
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: "Sign in to verify your order." }, { status: 401 });
  try {
    if (await rateLimit(getClientIp(request), "payment-verify-ip", 10, 10 * 60 * 1000) ||
        await rateLimit(user.id, "payment-verify-user", 8, 10 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many verification attempts. Please wait." }, { status: 429 });
    }
    const body = await request.json() as { reference?: string };
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!reference) return Response.json({ ok: false, error: "Payment reference is required." }, { status: 400 });

    const [reservation] = await db.select({ userId: marketplaceReservations.userId, status: marketplaceReservations.status })
      .from(marketplaceReservations).where(eq(marketplaceReservations.reference, reference)).limit(1);
    if (!reservation || reservation.userId !== user.id) return Response.json({ ok: false, error: "Order not found." }, { status: 404 });

    const transaction = await verifyPaystackReference(reference);
    if (transaction.status !== "success") return Response.json({ ok: false, error: "Paystack has not confirmed this payment yet." }, { status: 409 });
    const result = await finalizeMarketplacePayment(reference, transaction);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("[PAYMENT VERIFY] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Payment verification failed." }, { status: 503 });
  }
}
