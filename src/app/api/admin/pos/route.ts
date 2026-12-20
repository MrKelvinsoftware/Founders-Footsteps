import { db } from "@/db";
import { receipts } from "@/db/schema";
import { desc } from "drizzle-orm";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import { randomBytes } from "node:crypto";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

function generateReceiptNumber(type: string): string {
  const prefix =
    ({
      construction_estimate: "EST",
      trip_ticket: "TRP",
      event_receipt: "EVT",
      service_receipt: "SVC",
      order_receipt: "ORD",
    } as Record<string, string>)[type] ?? "RCP";

  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `FF-${prefix}-${year}${month}-${rand}`;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const allReceipts = await db
      .select({
        id: receipts.id,
        receiptNumber: receipts.receiptNumber,
        type: receipts.type,
        status: receipts.status,
        customerName: receipts.customerName,
        customerEmail: receipts.customerEmail,
        customerPhone: receipts.customerPhone,
        total: receipts.total,
        currency: receipts.currency,
        title: receipts.title,
        createdAt: receipts.createdAt,
        sentAt: receipts.sentAt,
        paidAt: receipts.paidAt,
      })
      .from(receipts)
      .orderBy(desc(receipts.createdAt));

    return Response.json({ ok: true, receipts: allReceipts });
  } catch (e) {
    console.error("[POS] GET error:", e);
    return Response.json({ ok: false, receipts: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await req.text();
    if (raw.length > 100_000) return Response.json({ ok: false, error: "Receipt details are too large." }, { status: 413 });
    const body = JSON.parse(raw);
    const {
      type,
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      title,
      description,
      notes,
      terms,
      validUntil,
      items,
      subtotal,
      laborCost,
      tax,
      discount,
      total,
      currency,
      tripDetails,
      metadata,
      submissionId,
      bookingId,
      orderId,
      userId,
    } = body;

    const numericTotal = Number(total);
    if (!Number.isFinite(numericTotal) || numericTotal <= 0 || numericTotal > 100_000_000 ||
        (currency !== undefined && !["GHS", "USD"].includes(currency)) ||
        (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) ||
        (items !== undefined && (!Array.isArray(items) || items.length > 50)) ||
        (type !== undefined && !["construction_estimate", "trip_ticket", "event_receipt", "service_receipt", "order_receipt"].includes(type))) {
      return Response.json({ ok: false, error: "Enter a valid receipt type, customer email, currency and positive total." }, { status: 400 });
    }

    const receiptNumber = generateReceiptNumber(type ?? "service_receipt");

    const [newReceipt] = await db
      .insert(receipts)
      .values({
        receiptNumber,
        type: type ?? "service_receipt",
        status: "draft",
        customerName,
        customerEmail,
        customerPhone,
        customerAddress,
        title,
        description,
        notes,
        terms,
        validUntil: validUntil ? new Date(validUntil) : null,
        items,
        subtotal: subtotal?.toString() ?? null,
        laborCost: laborCost?.toString() ?? null,
        tax: tax?.toString() ?? null,
        discount: discount?.toString() ?? null,
        total: numericTotal.toFixed(2),
        currency: currency ?? "GHS",
        tripDetails,
        metadata,
        submissionId: submissionId ?? null,
        bookingId: bookingId ?? null,
        orderId: orderId ?? null,
        userId: userId ?? null,
      })
      .returning();

    return Response.json({ ok: true, receipt: newReceipt });
  } catch (e) {
    console.error("[POS] POST error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
