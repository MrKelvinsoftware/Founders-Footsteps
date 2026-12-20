import { db } from "@/db";
import { submissions } from "@/db/schema";
import { desc, eq, and, or, sql, isNull } from "drizzle-orm";
import { generateBookingNumber } from "@/lib/otp";
import { classifySubmission, generateSummary } from "@/lib/intelligence";
import { sendOrderConfirmation } from "@/lib/email";
import { getSessionUser } from "@/lib/session";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["construction", "event", "salon", "travel", "logistics", "tech-repair", "car-rental", "graphic-design"]);
const QUERY_TYPES = new Set([...ALLOWED_TYPES, "marketplace"]);

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max) : "";
}

function safePayload(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const serialized = JSON.stringify(value);
  if (serialized.length > 12_000) throw new Error("Submission details are too large.");
  const copy = JSON.parse(serialized) as Record<string, unknown>;
  for (const key of ["paymentReference", "reference", "transactionReference", "paymentStatus", "paid", "amount", "total", "orderStatus", "trackingNumber", "_kind", "_priority", "_team"]) delete copy[key];
  return copy;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const session = await getSessionUser();
    if (!session) return Response.json({ ok: false, error: "Authentication required." }, { status: 401, headers: { "Cache-Control": "no-store" } });

    const conditions = [];
    const type = url.searchParams.get("type");
    const status = url.searchParams.get("status");
    const mine = url.searchParams.get("mine") === "1";
    if (type && QUERY_TYPES.has(type)) conditions.push(eq(submissions.type, type));
    if (status && /^[a-z_]{2,40}$/.test(status)) conditions.push(eq(submissions.status, status));
    if (mine || session.role !== "admin") {
      conditions.push(or(eq(submissions.userId, session.id), and(isNull(submissions.userId), sql`lower(${submissions.email}) = lower(${session.email})`)));
    }

    const rows = await db.select().from(submissions)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(submissions.createdAt)).limit(session.role === "admin" && !mine ? 200 : 100);

    const data = rows.map((row) => ({
      id: row.id, type: row.type, status: row.status,
      kind: (row.payload as Record<string, unknown>)?._kind ?? row.type,
      total: row.total ? Number(row.total) : undefined,
      currency: row.currency,
      customer: row.firstName ? { firstName: row.firstName, lastName: row.lastName, email: row.email, phone: row.phone } : undefined,
      summary: row.summary, payload: row.payload || {}, createdAt: row.createdAt.toISOString(),
    }));
    return Response.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[SUBMISSION] GET failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Could not load submissions." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    if (await rateLimit(getClientIp(req), "submission-ip", 8, 10 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many requests. Please wait before sending another enquiry." }, { status: 429 });
    }
    const raw = await req.text();
    if (raw.length > 20_000) return Response.json({ ok: false, error: "Submission is too large." }, { status: 413 });
    const body = JSON.parse(raw) as Record<string, unknown>;
    const type = cleanText(body.type, 40);
    if (!ALLOWED_TYPES.has(type) || type === "marketplace") {
      return Response.json({ ok: false, error: "This request type must use its dedicated secure workflow." }, { status: 403 });
    }

    const customer = body.customer && typeof body.customer === "object" && !Array.isArray(body.customer) ? body.customer as Record<string, unknown> : {};
    const email = cleanText(customer.email, 254).toLowerCase();
    const firstName = cleanText(customer.firstName, 80);
    const lastName = cleanText(customer.lastName, 80);
    const phone = cleanText(customer.phone, 30);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !firstName || !lastName) {
      return Response.json({ ok: false, error: "Enter your name and a valid email address." }, { status: 400 });
    }
    if (await rateLimit(email, "submission-email", 5, 60 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many enquiries from this email. Please try again later." }, { status: 429 });
    }

    const session = await getSessionUser();
    if (session && session.email.toLowerCase() !== email) {
      return Response.json({ ok: false, error: "Use the email address associated with your signed-in account." }, { status: 403 });
    }

    const payload = safePayload(body.payload);
    const summary = cleanText(body.summary, 500) || generateSummary(type, payload, undefined);
    const classification = classifySubmission(type, payload, undefined);
    const trackingNumber = generateBookingNumber();
    const storedPayload = { ...payload, trackingNumber, _kind: classification.kind, _priority: classification.priority, _team: classification.assignedTeam };

    const [row] = await db.insert(submissions).values({
      type,
      userId: session?.id ?? null,
      status: "pending",
      total: null, // Public enquiries never create a payable or paid order.
      currency: "GHS",
      firstName,
      lastName,
      email,
      phone: phone || null,
      summary,
      payload: storedPayload,
    }).returning();

    // A failed email delivery does not undo the saved enquiry. It is logged for
    // operational monitoring; the admin can still see the submission.
    await sendOrderConfirmation({ to: email, name: `${firstName} ${lastName}`.trim(), ref: trackingNumber, summary, isOrder: false, currency: "GHS" })
      .catch((error) => console.error("[SUBMISSION] Confirmation email failed:", error instanceof Error ? error.message : "unknown error"));

    return Response.json({ ok: true, data: {
      id: row.id, type: row.type, kind: classification.kind, priority: classification.priority,
      status: row.status, trackingNumber, summary, currency: row.currency,
      customer: { firstName: row.firstName, lastName: row.lastName, email: row.email, phone: row.phone },
      payload: row.payload || {}, createdAt: row.createdAt.toISOString(),
    } }, { status: 201 });
  } catch (error) {
    console.error("[SUBMISSION] POST failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not submit your enquiry." }, { status: 503 });
  }
}
