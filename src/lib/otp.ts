import { db } from "@/db";
import { otpCodes, users } from "@/db/schema";
import { eq, and, gt, isNull } from "drizzle-orm";
import { sendOtpEmail } from "@/lib/email";

// Generate a 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Generate a unique tracking/order number
export function generateTrackingNumber(prefix: string): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `FF-${prefix}-${year}${month}${day}-${random}`;
}

// Generate order number: FF-ORD-240115-0001
export function generateOrderNumber(): string {
  return generateTrackingNumber("ORD");
}

// Generate booking number: FF-BK-240115-0001
export function generateBookingNumber(): string {
  return generateTrackingNumber("BK");
}

interface SendOTPResult {
  success: boolean;
  message: string;
  expiresAt?: Date;
}

// Create and send OTP via email
export async function sendEmailOTP(
  email: string,
  type: "email_verification" | "password_reset" | "login",
  userId?: string
): Promise<SendOTPResult> {
  try {
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP in database
    await db.insert(otpCodes).values({
      userId: userId || null,
      email,
      code,
      type,
      expiresAt,
    });

    // Send via unified email provider (Brevo → Resend → console)
    const otpType = type === "email_verification" ? "register"
                  : type === "password_reset" ? "reset"
                  : "login";

    await sendOtpEmail({
      to: email,
      name: email.split("@")[0],
      code,
      type: otpType as "register" | "reset" | "login",
      expiresMinutes: 10,
    });

    return {
      success: true,
      message: "Verification code sent to your email",
      expiresAt,
    };
  } catch (error) {
    console.error("Error sending OTP:", error);
    return {
      success: false,
      message: "Failed to send verification code. Please try again.",
    };
  }
}

// Verify OTP
export async function verifyOTP(
  email: string,
  code: string,
  type: string
): Promise<{ success: boolean; message: string; userId?: string }> {
  try {
    // Find valid OTP
    const [otp] = await db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.email, email),
          eq(otpCodes.code, code),
          eq(otpCodes.type, type),
          gt(otpCodes.expiresAt, new Date()),
          isNull(otpCodes.usedAt)
        )
      )
      .limit(1);

    if (!otp) {
      return {
        success: false,
        message: "Invalid or expired verification code",
      };
    }

    // Mark OTP as used
    await db
      .update(otpCodes)
      .set({ usedAt: new Date() })
      .where(eq(otpCodes.id, otp.id));

    // If email verification, update user
    if (type === "email_verification" && otp.userId) {
      await db
        .update(users)
        .set({ emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, otp.userId));
    }

    return {
      success: true,
      message: "Verification successful",
      userId: otp.userId || undefined,
    };
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return {
      success: false,
      message: "Verification failed. Please try again.",
    };
  }
}

// Resend OTP (invalidate old ones first)
export async function resendOTP(
  email: string,
  type: "email_verification" | "password_reset" | "login",
  userId?: string
): Promise<SendOTPResult> {
  // Invalidate existing OTPs for this email/type
  await db
    .update(otpCodes)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(otpCodes.email, email),
        eq(otpCodes.type, type),
        isNull(otpCodes.usedAt)
      )
    );

  // Send new OTP
  return sendEmailOTP(email, type, userId);
}
