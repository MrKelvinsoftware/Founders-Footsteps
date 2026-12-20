import { db } from "@/db";
import { users, submissions, inboxMessages } from "@/db/schema";
import { desc, eq, or, ilike, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";
import { sendEmail, escapeHtml, getPublicSiteUrl } from "@/lib/email";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").slice(0, 100).replace(/[\%_]/g, "\\$&");
    const pageValue = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const limitValue = Number.parseInt(searchParams.get("limit") ?? "50", 10);
    const page = Number.isFinite(pageValue) ? Math.max(1, pageValue) : 1;
    const limit = Number.isFinite(limitValue) ? Math.min(100, Math.max(1, limitValue)) : 50;
    const offset = (page - 1) * limit;

    // Build search condition — escape wildcard chars to prevent abuse
    const whereClause = search
      ? or(
          ilike(users.email, `%${search}%`),
          ilike(users.firstName, `%${search}%`),
          ilike(users.lastName, `%${search}%`),
          ilike(users.phone, `%${search}%`)
        )
      : undefined;

    const [allUsers, [{ count }]] = await Promise.all([
      db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          phone: users.phone,
          role: users.role,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        })
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .where(whereClause),
    ]);

    // Enrich each user with submission activity (batch query by email)
    const submissionActivity =
      allUsers.length > 0
        ? await db
            .select({
              email: submissions.email,
              count: sql<number>`count(*)`.as("count"),
              totalSpent: sql<number>`COALESCE(SUM(CAST(${submissions.total} AS DECIMAL)), 0)`.as(
                "total_spent"
              ),
              lastActivity: sql<string>`MAX(${submissions.createdAt})`.as("last_activity"),
            })
            .from(submissions)
            .where(
              sql`${submissions.email} IN (${sql.join(
                allUsers.map((u) => sql`${u.email}`),
                sql`, `
              )})`
            )
            .groupBy(submissions.email)
        : [];

    const activityMap = new Map(submissionActivity.map((s) => [s.email?.toLowerCase(), s]));

    const enriched = allUsers.map((user) => {
      const activity = activityMap.get(user.email.toLowerCase());
      const now = Date.now();
      const accountAgeDays = Math.floor(
        (now - new Date(user.createdAt).getTime()) / 86_400_000
      );
      const lastActivityDate = activity?.lastActivity
        ? new Date(activity.lastActivity)
        : new Date(user.updatedAt);
      const daysSinceActivity = Math.floor(
        (now - lastActivityDate.getTime()) / 86_400_000
      );
      return {
        ...user,
        name:
          `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
          user.email.split("@")[0],
        orderCount: Number(activity?.count ?? 0),
        totalSpent: Number(activity?.totalSpent ?? 0),
        lastActivity: activity?.lastActivity ?? user.updatedAt,
        accountAgeDays,
        daysSinceActivity,
        isInactive: daysSinceActivity > 90,
      };
    });

    return Response.json({
      ok: true,
      customers: enriched,
      pagination: {
        page,
        limit,
        total: Number(count),
        totalPages: Math.ceil(Number(count) / limit),
      },
    });
  } catch (e) {
    console.error("[CUSTOMERS] GET error:", e);
    return Response.json({ ok: false, customers: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (await rateLimit(getClientIp(request), "admin-customer-action-ip", 60, 60 * 60 * 1000) || await rateLimit(admin.id, "admin-customer-action", 100, 60 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Admin action limit reached. Try again later." }, { status: 429 });
    }
    const raw = await request.text();
    if (raw.length > 15_000) return Response.json({ ok: false, error: "Message is too large." }, { status: 413 });
    const body = JSON.parse(raw);
    const { action, userId, title, message, type = "system" } = body as {
      action?: string;
      userId?: string;
      title?: string;
      message?: string;
      type?: string;
    };

    if (action === "send_message") {
      if (!userId || typeof title !== "string" || typeof message !== "string" || !title.trim() || !message.trim() || title.length > 160 || message.length > 5000 || !["system", "order", "booking", "promotion", "announcement"].includes(type)) {
        return Response.json({ ok: false, error: "Enter a valid customer, message title and message." }, { status: 400 });
      }
      const [targetUserExists] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
      if (!targetUserExists) return Response.json({ ok: false, error: "Customer not found." }, { status: 404 });

      // 1. Insert into site inbox so the customer sees it on the platform
      const [newMessage] = await db
        .insert(inboxMessages)
        .values({ userId, title, message, type, priority: "normal" })
        .returning();

      // 2. Also send a real email so they see it even if they're not logged in
      try {
        const [targetUser] = await db
          .select({ email: users.email, firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);

        if (targetUser?.email) {
          const customerName = `${targetUser.firstName || ""} ${targetUser.lastName || ""}`.trim() || "Valued Customer";
          const emailHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:580px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
  <div style="background:#1e293b;padding:28px;text-align:center;">
    <span style="color:#fff;font-size:20px;font-weight:700;">Founders &amp; Footsteps</span>
  </div>
  <div style="padding:32px;">
    <h2 style="color:#1e293b;font-size:20px;font-weight:700;margin:0 0 4px;">Message from our team</h2>
    <p style="color:#64748b;font-size:13px;margin:0 0 24px;">Hi ${escapeHtml(customerName)},</p>
    <div style="background:#f8fafc;border-left:4px solid #2563eb;border-radius:8px;padding:20px;margin:0 0 24px;">
      <p style="color:#1e293b;font-size:14px;font-weight:600;margin:0 0 8px;">${escapeHtml(title)}</p>
      <p style="color:#475569;font-size:14px;line-height:1.6;margin:0;white-space:pre-wrap;">${escapeHtml(message)}</p>
    </div>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0;">
      ${getPublicSiteUrl() ? `You can also view this message in your <a href="${escapeHtml(getPublicSiteUrl())}/inbox" style="color:#2563eb;">site inbox</a>.` : "You can also view this message in your account inbox."}
    </p>
  </div>
  <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px;text-align:center;">
    <p style="color:#cbd5e1;font-size:10px;margin:6px 0 0;">&copy; ${new Date().getFullYear()} Founders &amp; Footsteps &middot; Ghana</p>
  </div>
</div></body></html>`;

          await sendEmail({
            to: targetUser.email,
            subject: title,
            html: emailHtml,
          });
        }
      } catch (emailErr) {
        // Don't fail the whole request just because email failed
        console.error("[CUSTOMERS] Reply email failed:", emailErr);
      }

      return Response.json({ ok: true, message: newMessage });
    }

    if (action === "delete_user") {
      if (!userId) {
        return Response.json({ ok: false, error: "userId is required" }, { status: 400 });
      }

      // Prevent deleting the built-in admin account
      const [target] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!target) {
        return Response.json({ ok: false, error: "User not found" }, { status: 404 });
      }

      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      if (adminEmail && target.email.toLowerCase() === adminEmail) {
        return Response.json(
          { ok: false, error: "Cannot delete the built-in admin account" },
          { status: 403 }
        );
      }

      return Response.json({ ok: false, error: "Customer accounts are linked to order, enquiry and audit records. Direct deletion is disabled until a verified privacy-erasure workflow is implemented." }, { status: 409 });
    }

    return Response.json({ ok: false, error: "Invalid action" }, { status: 400 });
  } catch (e) {
    console.error("[CUSTOMERS] POST error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
