import { NextRequest, NextResponse } from "next/server";
import { createBroadcastMessage, sendInboxMessage } from "@/lib/inbox";
import { db } from "@/db";
import { broadcastMessages } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const broadcasts = await db
      .select()
      .from(broadcastMessages)
      .orderBy(desc(broadcastMessages.createdAt))
      .limit(100);

    return NextResponse.json({ broadcasts });
  } catch (error) {
    console.error("[ADMIN INBOX] GET error:", error);
    return NextResponse.json({ error: "Failed to fetch broadcasts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (await rateLimit(getClientIp(request), "admin-inbox-ip", 30, 60 * 60 * 1000) || await rateLimit(admin.id, "admin-inbox", 100, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Message sending limit reached." }, { status: 429 });
    }
    const raw = await request.text();
    if (raw.length > 15_000) return NextResponse.json({ error: "Message is too large." }, { status: 413 });
    const body = JSON.parse(raw);
    const {
      type: messageType,
      title,
      message,
      notificationType,
      priority,
      targetRole,
      serviceLine,
      targetUserId,
      expiresAt,
    } = body as {
      type?: string;
      title?: string;
      message?: string;
      notificationType?: string;
      priority?: string;
      targetRole?: string;
      serviceLine?: string;
      targetUserId?: string;
      expiresAt?: string;
    };

    if (typeof title !== "string" || typeof message !== "string" || typeof notificationType !== "string" || !title.trim() || !message.trim() || title.length > 160 || message.length > 5000 || !["promotion", "announcement", "system", "maintenance", "order_update", "booking_update", "delivery_update", "payment_update", "welcome"].includes(notificationType)) {
      return NextResponse.json(
        { error: "title, message, and notificationType are required" },
        { status: 400 }
      );
    }

    if (messageType === "broadcast") {
      if (!["promotion", "announcement", "system", "maintenance"].includes(notificationType)) return NextResponse.json({ error: "Broadcast type must be promotion, announcement, system or maintenance." }, { status: 400 });
      if (expiresAt && (!Number.isFinite(new Date(expiresAt).getTime()) || new Date(expiresAt) <= new Date())) return NextResponse.json({ error: "Expiration date must be in the future." }, { status: 400 });
      if (!["low", "normal", "high", "urgent"].includes(priority || "normal")) return NextResponse.json({ error: "Invalid message priority." }, { status: 400 });
      if (targetRole && !["customer", "staff"].includes(targetRole)) return NextResponse.json({ error: "Invalid target role." }, { status: 400 });
      const broadcast = await createBroadcastMessage({
        title,
        message,
        type: notificationType as "promotion" | "announcement" | "system" | "maintenance",
        priority: (priority as "low" | "normal" | "high" | "urgent") ?? "normal",
        targetRole: (targetRole as "customer" | "staff") ?? null,
        serviceLine: typeof serviceLine === "string" ? serviceLine.slice(0, 80) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      });
      return NextResponse.json({ success: true, message: "Broadcast sent", broadcast });
    }

    if (messageType === "direct" && targetUserId) {
      if (!["low", "normal", "high", "urgent"].includes(priority || "normal")) return NextResponse.json({ error: "Invalid message priority." }, { status: 400 });
      if (!["order_update", "booking_update", "promotion", "announcement", "system", "delivery_update", "payment_update", "welcome"].includes(notificationType)) return NextResponse.json({ error: "Invalid notification type." }, { status: 400 });
      const msg = await sendInboxMessage({
        userId: targetUserId,
        title,
        message,
        type: notificationType as Parameters<typeof sendInboxMessage>[0]["type"],
        priority: (priority as "low" | "normal" | "high" | "urgent") ?? "normal",
      });
      return NextResponse.json({ success: true, message: "Message sent", inboxMessage: msg });
    }

    return NextResponse.json(
      { error: "Invalid messageType or missing targetUserId for direct message" },
      { status: 400 }
    );
  } catch (error) {
    console.error("[ADMIN INBOX] POST error:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
