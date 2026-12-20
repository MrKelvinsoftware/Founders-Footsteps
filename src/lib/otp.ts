import "server-only";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import { db } from "@/db";
import { otpCodes, users } from "@/db/schema";
import { and, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { sendOtpEmail } from "@/lib/email";

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

export function generateOTP(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashOTP(code: string, email: string, type: string): string {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("OTP_SECRET must be configured with at least 32 characters.");
  }
  return createHmac("sha256", secret)
    .update(`${email.trim().toLowerCase()}:${type}:${code}`)
    .digest("hex");
}

function randomReference(prefix: string): string {
  const date = new Date();
  const ymd = `${String(date.getFullYear()).slice(-2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `FF-${prefix}-${ymd}-${randomBytes(6).toString("hex").toUpperCase()}`;
}

export function generateTrackingNumber(prefix: string): string {
  return randomReference(prefix);
}
export function generateOrderNumber(): string {
  return generateTrackingNumber("ORD");
}
export function generateBookingNumber(): string {
  return generateTrackingNumber("BK");
}

interface SendOTPResult {
  success: boolean;
  message: string;
  expiresAt?: Date;
}

export async function sendEmailOTP(
  email: string,
  type: "email_verification" | "password_reset" | "login",
  userId?: string,
): Promise<SendOTPResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateOTP();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  const storedCode = hashOTP(code, normalizedEmail, type);

  try {
    await db.transaction(async (tx) => {
      await tx.update(otpCodes)
        .set({ usedAt: new Date() })
        .where(and(eq(otpCodes.email, normalizedEmail), eq(otpCodes.type, type), isNull(otpCodes.usedAt)));
      await tx.insert(otpCodes).values({
        userId: userId || null,
        email: normalizedEmail,
        code: storedCode,
        type,
        expiresAt,
        attempts: 0,
      });
    });

    const emailType = type === "email_verification" ? "register" : type === "password_reset" ? "reset" : "login";
    const result = await sendOtpEmail({
      to: normalizedEmail,
      name: normalizedEmail.split("@")[0],
      code,
      type: emailType,
      expiresMinutes: 10,
    });

    if (!result.ok) {
      await db.update(otpCodes)
        .set({ usedAt: new Date() })
        .where(and(eq(otpCodes.email, normalizedEmail), eq(otpCodes.type, type), eq(otpCodes.code, storedCode), isNull(otpCodes.usedAt)));
      return { success: false, message: "We could not deliver your verification email. Please try again later." };
    }

    return { success: true, message: "Verification code sent to your email.", expiresAt };
  } catch (error) {
    console.error("[OTP] Could not create or deliver OTP:", error instanceof Error ? error.message : "unknown error");
    return { success: false, message: "We could not send a verification code. Please try again later." };
  }
}

export async function verifyOTP(
  email: string,
  code: string,
  type: "email_verification" | "password_reset" | "login",
): Promise<{ success: boolean; message: string; userId?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^\d{6}$/.test(code)) return { success: false, message: "Invalid or expired verification code." };
  const now = new Date();
  const hashed = hashOTP(code, normalizedEmail, type);

  try {
    return await db.transaction(async (tx) => {
      const [consumed] = await tx.update(otpCodes)
        .set({ usedAt: now })
        .where(and(
          eq(otpCodes.email, normalizedEmail),
          eq(otpCodes.code, hashed),
          eq(otpCodes.type, type),
          gt(otpCodes.expiresAt, now),
          lt(otpCodes.attempts, OTP_MAX_ATTEMPTS),
          isNull(otpCodes.usedAt),
        ))
        .returning({ id: otpCodes.id, userId: otpCodes.userId });

      if (!consumed) {
        await tx.update(otpCodes)
          .set({
            attempts: sql`${otpCodes.attempts} + 1`,
            usedAt: sql`CASE WHEN ${otpCodes.attempts} + 1 >= ${OTP_MAX_ATTEMPTS} THEN ${now} ELSE ${otpCodes.usedAt} END`,
          })
          .where(and(
            eq(otpCodes.email, normalizedEmail),
            eq(otpCodes.type, type),
            gt(otpCodes.expiresAt, now),
            isNull(otpCodes.usedAt),
          ));
        return { success: false, message: "Invalid or expired verification code." };
      }

      if (type === "email_verification" && consumed.userId) {
        await tx.update(users)
          .set({ emailVerified: true, updatedAt: now })
          .where(eq(users.id, consumed.userId));
      }

      return { success: true, message: "Verification successful.", userId: consumed.userId || undefined };
    });
  } catch (error) {
    console.error("[OTP] Verification failed:", error instanceof Error ? error.message : "unknown error");
    return { success: false, message: "Verification failed. Please try again." };
  }
}

export async function resendOTP(
  email: string,
  type: "email_verification" | "password_reset" | "login",
  userId?: string,
): Promise<SendOTPResult> {
  return sendEmailOTP(email, type, userId);
}
