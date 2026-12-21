import { NextRequest, NextResponse } from "next/server";
import { sendReceipt } from "@/lib/receipt";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    if (await rateLimit(getClientIp(request), "receipt-send-ip", 20, 60 * 60 * 1000)) {
      return NextResponse.json({ ok: false, error: "Receipt sending limit reached. Try again later." }, { status: 429 });
    }
    const body = await request.json() as Record<string, unknown>;
    const trackingNumber = typeof body.trackingNumber === "string" ? body.trackingNumber.trim().slice(0, 100) : "";
    const type = (typeof body.type === "string" && (body.type === "order" || body.type === "booking"))
      ? body.type as "order" | "booking"
      : "order" as const;
    const customerName = typeof body.customerName === "string" ? body.customerName.trim().slice(0, 120) : "";
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const total = Number(body.total);
    if (!trackingNumber || !customerName || !Number.isFinite(total) || total <= 0 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ ok: false, error: "A valid reference, customer, email and total are required." }, { status: 400 });
    }
    const result = await sendReceipt({
      trackingNumber, type, customerName, customerEmail,
      customerPhone: typeof body.customerPhone === "string" ? body.customerPhone.slice(0, 30) : undefined,
      customerWhatsApp: typeof body.customerWhatsApp === "string" ? body.customerWhatsApp.slice(0, 30) : undefined,
      items: Array.isArray(body.items) ? body.items.slice(0, 30) : [],
      serviceName: typeof body.serviceName === "string" ? body.serviceName.slice(0, 120) : undefined,
      serviceDate: typeof body.serviceDate === "string" ? body.serviceDate.slice(0, 80) : undefined,
      serviceTime: typeof body.serviceTime === "string" ? body.serviceTime.slice(0, 80) : undefined,
      subtotal: Number(body.subtotal) || 0, tax: Number(body.tax) || 0, shipping: Number(body.shipping) || 0,
      total, currency: body.currency === "USD" ? "USD" : "GHS",
      paymentMethod: typeof body.paymentMethod === "string" ? body.paymentMethod.slice(0, 80) : undefined,
      estimatedDelivery: typeof body.estimatedDelivery === "string" ? body.estimatedDelivery.slice(0, 120) : undefined,
      notes: typeof body.notes === "string" ? body.notes.slice(0, 500) : undefined,
    });
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("[RECEIPT] Send failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ ok: false, error: "Receipt could not be sent." }, { status: 503 });
  }
}
