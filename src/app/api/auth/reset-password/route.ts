import { db } from "@/db";
import { users, otpCodes } from "@/db/schema";
import { eq, and, gt, isNull, lt, sql } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";
import { hashOTP } from "@/lib/otp";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const MAX_ATTEMPTS = 5;

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    const body = await req.json() as { email?: string; code?: string; newPassword?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code) || newPassword.length < 12 || newPassword.length > 128) {
      return Response.json({ ok: false, error: "Enter a valid email and code. Your new password must contain at least 12 characters." }, { status: 400 });
    }
    if (await rateLimit(getClientIp(req), "password-reset-ip", 5, 30 * 60 * 1000) ||
        await rateLimit(email, "password-reset-email", 5, 30 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many reset attempts. Please try again later." }, { status: 429 });
    }

    const passwordHash = await hashPassword(newPassword);
    const now = new Date();
    const result = await db.transaction(async (tx) => {
      const [otp] = await tx.update(otpCodes).set({ usedAt: now })
        .where(and(
          eq(otpCodes.email, email),
          eq(otpCodes.code, hashOTP(code, email, "password_reset")),
          eq(otpCodes.type, "password_reset"),
          gt(otpCodes.expiresAt, now),
          lt(otpCodes.attempts, MAX_ATTEMPTS),
          isNull(otpCodes.usedAt),
        ))
        .returning({ userId: otpCodes.userId });

      if (!otp) {
        await tx.update(otpCodes).set({
          attempts: sql`${otpCodes.attempts} + 1`,
          usedAt: sql`CASE WHEN ${otpCodes.attempts} + 1 >= ${MAX_ATTEMPTS} THEN ${now} ELSE ${otpCodes.usedAt} END`,
        }).where(and(eq(otpCodes.email, email), eq(otpCodes.type, "password_reset"), gt(otpCodes.expiresAt, now), isNull(otpCodes.usedAt)));
        return false;
      }
      const updated = await tx.update(users).set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: now })
        .where(eq(users.email, email)).returning({ id: users.id });
      return updated.length > 0;
    });

    if (!result) return Response.json({ ok: false, error: "Invalid or expired code. Request a new code and try again." }, { status: 400 });
    return Response.json({ ok: true, message: "Password updated. You can now sign in." });
  } catch (error) {
    console.error("[PASSWORD RESET] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Password reset is temporarily unavailable." }, { status: 503 });
  }
}
