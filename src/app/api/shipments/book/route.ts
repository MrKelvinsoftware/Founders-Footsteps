import { NextRequest } from "next/server";
import {
  loadShipments,
  saveShipments,
  findByPaymentRef,
  generateTrackingNumber,
  SHIPMENT_TYPES,
  type Shipment,
  type ShipmentType,
} from "@/lib/shipments";
import { verifyPaystackTransaction } from "@/lib/payments";
import { sendShipmentEmail } from "@/lib/shipmentEmail";

export const dynamic = "force-dynamic";

/**
 * POST /api/shipments/book
 *
 * Creates a trackable shipment from a PAID logistics booking.
 *
 * This is the step that was missing: customers paid for air/sea/domestic
 * freight, a submission was recorded for the admin, but no shipment was ever
 * created — so no tracking number existed and /track could only ever return
 * 404. Without a shipment there was nothing to track.
 *
 * Security model:
 *   • The route is public (customers are not logged in at checkout), but it
 *     will not create anything until Paystack confirms the reference was
 *     actually paid. A forged reference gets 402.
 *   • Idempotent on `reference`: retrying after a network blip returns the
 *     same shipment instead of issuing a second tracking number.
 *   • Amount, when supplied, is checked against the verified transaction.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      reference?: string;
      type?: string;
      customer?: { firstName?: string; lastName?: string; email?: string; phone?: string };
      origin?: string;
      destination?: string;
      description?: string;
      weight?: number | string;
      estimatedDelivery?: string;
      loadingDate?: string;
      serviceLabel?: string;
      amountGHS?: number;
      submissionId?: string;
    };

    const reference = body.reference?.trim();
    if (!reference) {
      return Response.json({ ok: false, error: "Missing payment reference." }, { status: 400 });
    }

    const email = body.customer?.email?.trim();
    if (!email) {
      return Response.json({ ok: false, error: "Customer email is required." }, { status: 400 });
    }

    const type = (SHIPMENT_TYPES as string[]).includes(body.type ?? "")
      ? (body.type as ShipmentType)
      : "domestic";

    const store = await loadShipments();

    // ── Idempotency ────────────────────────────────────────────────────────
    const existing = findByPaymentRef(store, reference);
    if (existing) {
      return Response.json({ ok: true, data: existing, duplicate: true });
    }

    // ── Verify the money actually moved (never trust the client callback) ──
    const verification = await verifyPaystackTransaction(reference);
    if (!verification.ok || !verification.paid) {
      return Response.json(
        {
          ok: false,
          error:
            "We could not verify this payment" +
            (verification.message ? ` (${verification.message})` : "") +
            ". No shipment was created.",
        },
        { status: 402 },
      );
    }

    // ── Amount check ───────────────────────────────────────────────────────
    if (typeof body.amountGHS === "number" && body.amountGHS > 0) {
      const paidPesewas = verification.amountPesewas ?? Math.round((verification.amount ?? 0) * 100);
      const expectedPesewas = Math.round(body.amountGHS * 100);
      if (paidPesewas !== expectedPesewas) {
        return Response.json(
          { ok: false, error: "Payment amount does not match the booking total." },
          { status: 402 },
        );
      }
    }

    // ── Create the shipment ────────────────────────────────────────────────
    const now = new Date().toISOString();
    const origin = body.origin?.trim() || "Accra, Ghana";
    const weight = typeof body.weight === "string" ? parseFloat(body.weight) : body.weight;

    const shipment: Shipment = {
      id: `shp_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      trackingNumber: generateTrackingNumber(type),
      type,
      customerName:
        `${body.customer?.firstName ?? ""} ${body.customer?.lastName ?? ""}`.trim() || "Customer",
      customerEmail: email,
      customerPhone: body.customer?.phone,
      origin,
      destination: body.destination?.trim() || origin,
      description: body.description?.trim() || body.serviceLabel?.trim() || "Freight shipment",
      weight: Number.isFinite(weight as number) ? (weight as number) : undefined,
      estimatedDelivery: body.estimatedDelivery?.trim() || "",
      loadingDate: body.loadingDate?.trim(),
      currentStatus: "order_placed",
      currentLocation: origin,
      events: [
        {
          status: "order_placed",
          location: origin,
          description: "Booking confirmed and payment received — your shipment is registered.",
          timestamp: now,
          reached: true,
        },
        {
          status: "payment_confirmed",
          location: origin,
          description: `Payment verified (ref ${reference}).`,
          timestamp: now,
          reached: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
      submissionId: body.submissionId,
      paymentRef: reference,
      serviceLabel: body.serviceLabel,
    };

    store.shipments.unshift(shipment);
    await saveShipments(store);

    // ── Email the customer their tracking number ───────────────────────────
    try {
      await sendShipmentEmail(shipment, "created");
    } catch (e) {
      // A failed email must not fail the booking — the shipment exists and
      // the number is shown on screen regardless.
      console.error("[SHIPMENTS] tracking email failed:", e);
    }

    return Response.json({ ok: true, data: shipment });
  } catch (e) {
    console.error("[SHIPMENTS] book failed:", e);
    return Response.json({ ok: false, error: "Could not create shipment." }, { status: 500 });
  }
}
