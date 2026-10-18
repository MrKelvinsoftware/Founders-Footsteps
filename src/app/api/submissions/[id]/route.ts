import { db } from "@/db";
import { submissions, products, services } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import {
  sendOrderAccepted,
  sendOrderShipped,
  sendOrderAtPickup,
  sendOrderOutForDelivery,
  sendOrderDelivered,
  sendBookingConfirmed,
  sendServiceCompleted,
} from "@/lib/notifications";

type Params = { params: Promise<{ id: string }> };

const ORDER_STATUSES = ["pending", "reviewed", "accepted", "completed", "rejected", "shipped", "at_pickup", "out_for_delivery", "delivered", "cancelled"] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

export async function PATCH(req: Request, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { status, driverName, driverPhone, pickupLocation, pickupCode, estimatedDelivery, instructions } = body as {
      status?: OrderStatus;
      driverName?: string;
      driverPhone?: string;
      pickupLocation?: string;
      pickupCode?: string;
      estimatedDelivery?: string;
      instructions?: string;
    };

    if (!status) {
      return Response.json({ ok: false, error: "status is required" }, { status: 400 });
    }

    const [current] = await db
      .select()
      .from(submissions)
      .where(eq(submissions.id, id))
      .limit(1);

    if (!current) {
      return Response.json({ ok: false, error: "Submission not found" }, { status: 404 });
    }

    // ── Restore inventory on cancel ───────────────────────────────────────────
    if (status === "cancelled" && current.status !== "cancelled") {
      const payload = (current.payload as Record<string, unknown>) ?? {};
      if (current.type === "marketplace" && payload.items) {
        const items = payload.items as Array<{ productId: string; quantity: number }>;
        for (const item of items) {
          if (item.productId) {
            await db
              .update(products)
              .set({ stock: sql`${products.stock} + ${item.quantity}`, updatedAt: new Date() })
              .where(eq(products.id, item.productId));
          }
        }
      } else if (payload.serviceId) {
        await db
          .update(services)
          .set({
            availableSlots: sql`LEAST(${services.maxSlots}, ${services.availableSlots} + 1)`,
            updatedAt: new Date(),
          })
          .where(eq(services.id, payload.serviceId as string));
      }
    }

    // ── Save the new status ───────────────────────────────────────────────────
    await db
      .update(submissions)
      .set({ status, updatedAt: new Date() })
      .where(eq(submissions.id, id));

    // ── Send notification email if customer email is available ────────────────
    const email = current.email;
    const name = `${current.firstName || ""} ${current.lastName || ""}`.trim() || "Customer";
    const payload = (current.payload as Record<string, unknown>) ?? {};
    const total = current.total ? parseFloat(String(current.total)) : undefined;
    const currency = current.currency || "GHS";
    const isMarketplace = current.type === "marketplace";
    const trackingNumber = (payload.trackingNumber as string | undefined) ?? id.slice(0, 8).toUpperCase();

    if (email && current.status !== status) {
      try {
        if (status === "accepted" || status === "reviewed") {
          if (isMarketplace) {
            await sendOrderAccepted({
              trackingNumber,
              customerName: name,
              customerEmail: email,
              total: total ?? 0,
              currency,
              estimatedDelivery,
            });
          } else {
            await sendBookingConfirmed({
              bookingNumber: trackingNumber,
              customerName: name,
              customerEmail: email,
              serviceName: payload.serviceName as string ?? current.type,
              serviceDate: payload.date as string | undefined,
              serviceTime: payload.time as string | undefined,
              total,
              currency,
              instructions,
            });
          }
        } else if (status === "shipped") {
          await sendOrderShipped({
            trackingNumber,
            customerName: name,
            customerEmail: email,
            total: total ?? 0,
            currency,
            driverName,
            driverPhone,
            estimatedDelivery,
          });
        } else if (status === "at_pickup") {
          await sendOrderAtPickup({
            trackingNumber,
            customerName: name,
            customerEmail: email,
            total: total ?? 0,
            currency,
            pickupLocation,
            pickupCode,
          });
        } else if (status === "out_for_delivery") {
          await sendOrderOutForDelivery({
            trackingNumber,
            customerName: name,
            customerEmail: email,
            total: total ?? 0,
            currency,
            driverName,
            driverPhone,
          });
        } else if (status === "delivered" || (status === "completed" && isMarketplace)) {
          await sendOrderDelivered({
            trackingNumber,
            customerName: name,
            customerEmail: email,
            total: total ?? 0,
            currency,
          });
        } else if (status === "completed" && !isMarketplace) {
          await sendServiceCompleted({
            bookingNumber: trackingNumber,
            customerName: name,
            customerEmail: email,
            serviceName: payload.serviceName as string ?? current.type,
            total,
            currency,
          });
        }
      } catch (emailErr) {
        console.error("[NOTIFICATION] Status email failed:", emailErr);
        // Don't fail the API call just because email failed
      }
    }

    return Response.json({
      ok: true,
      message: status === "cancelled" ? "Cancelled and inventory restored" : "Status updated",
    });
  } catch (e) {
    console.error("[SUBMISSION] PATCH error:", e);
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const [deleted] = await db
      .delete(submissions)
      .where(eq(submissions.id, id))
      .returning({ id: submissions.id });

    if (!deleted) {
      return Response.json({ ok: false, error: "Submission not found" }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (e) {
    console.error("[SUBMISSION] DELETE error:", e);
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Server error" },
      { status: 500 },
    );
  }
}
