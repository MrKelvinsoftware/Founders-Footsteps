import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendOtpEmail } from "@/lib/email";
import { generateOTP, hashOTP } from "@/lib/otp";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    if (await rateLimit(getClientIp(req), "resend-registration-ip", 3, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many requests. Please wait before requesting another code." }, { status: 429 });
    }
    const body = await req.json() as { email?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
    if (await rateLimit(email, "resend-registration-email", 3, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many requests. Please wait before requesting another code." }, { status: 429 });
    }

    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (user) return Response.json({ ok: false, error: "An account already exists. Please sign in." }, { status: 409 });
    const [pending] = await db.select().from(pendingRegistrations).where(eq(pendingRegistrations.email, email)).limit(1);
    if (!pending || pending.expiresAt <= new Date()) return Response.json({ ok: false, error: "No active registration was found. Please register again." }, { status: 404 });

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await db.update(pendingRegistrations).set({ otpCode: hashOTP(code, email, "registration"), expiresAt, attempts: 0 })
      .where(eq(pendingRegistrations.id, pending.id));
    const delivery = await sendOtpEmail({ to: email, name: pending.firstName, code, type: "register", expiresMinutes: 10 });
    if (!delivery.ok) {
      await db.update(pendingRegistrations).set({ expiresAt: new Date() }).where(eq(pendingRegistrations.id, pending.id));
      return Response.json({ ok: false, error: "We could not deliver your verification email. Please try again later." }, { status: 503 });
    }
    return Response.json({ ok: true, emailSent: true, expiresAt });
  } catch (error) {
    console.error("[RESEND OTP] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Unable to resend the code right now." }, { status: 503 });
  }
}
