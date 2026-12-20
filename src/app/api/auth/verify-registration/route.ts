import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { sendWelcomeMessage } from "@/lib/inbox";
import { sendWelcomeEmail } from "@/lib/email";
import { hashOTP } from "@/lib/otp";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const MAX_ATTEMPTS = 5;

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    if (await rateLimit(getClientIp(req), "verify-registration-ip", 10, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many verification attempts. Request a new code later." }, { status: 429 });
    }
    const body = await req.json() as { email?: string; code?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return Response.json({ ok: false, error: "Enter a valid email and six-digit code." }, { status: 400 });
    }
    if (await rateLimit(email, "verify-registration-email", 8, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many attempts. Request a new code later." }, { status: 429 });
    }

    const result = await db.transaction(async (tx) => {
      const [pending] = await tx.select().from(pendingRegistrations)
        .where(eq(pendingRegistrations.email, email)).for("update").limit(1);
      if (!pending || pending.expiresAt <= new Date() || pending.attempts >= MAX_ATTEMPTS) {
        return { ok: false as const, error: "Invalid or expired code. Please request a new one." };
      }
      const expected = hashOTP(code, email, "registration");
      if (pending.otpCode !== expected) {
        await tx.update(pendingRegistrations).set({
          attempts: sql`${pendingRegistrations.attempts} + 1`,
          expiresAt: pending.attempts + 1 >= MAX_ATTEMPTS ? new Date() : pending.expiresAt,
        }).where(eq(pendingRegistrations.id, pending.id));
        return { ok: false as const, error: "Invalid or expired code. Please request a new one." };
      }

      const [created] = await tx.insert(users).values({
        email: pending.email,
        passwordHash: pending.passwordHash,
        firstName: pending.firstName,
        lastName: pending.lastName,
        phone: pending.phone,
        role: "customer",
        emailVerified: true,
      }).onConflictDoNothing({ target: users.email }).returning();

      if (!created) return { ok: false as const, error: "An account already exists. Please sign in." };
      await tx.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pending.id));
      return { ok: true as const, user: created };
    });

    if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 });
    void Promise.all([
      sendWelcomeEmail({ to: result.user.email, name: result.user.firstName || "there" }).catch(() => undefined),
      sendWelcomeMessage(result.user.id, result.user.firstName || "there").catch(() => undefined),
    ]);
    return Response.json({ ok: true, message: "Email verified. Your account is ready. Please sign in.", data: {
      id: result.user.id, email: result.user.email, firstName: result.user.firstName,
      lastName: result.user.lastName, role: result.user.role,
    } });
  } catch (error) {
    console.error("[VERIFY-REGISTRATION] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Verification could not be completed. Please try again." }, { status: 503 });
  }
}
