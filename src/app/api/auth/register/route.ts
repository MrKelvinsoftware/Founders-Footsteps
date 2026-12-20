import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { sendOtpEmail } from "@/lib/email";
import { generateOTP, hashOTP } from "@/lib/otp";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    if (await rateLimit(getClientIp(req), "register-ip", 5, 60 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many attempts. Please try again later." }, { status: 429 });
    }
    const body = await req.json() as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !firstName || !lastName ||
        firstName.length > 80 || lastName.length > 80 || phone.length > 30 ||
        password.length < 12 || password.length > 128) {
      return Response.json({ ok: false, error: "Enter valid details. Passwords must contain at least 12 characters." }, { status: 400 });
    }
    if (await rateLimit(email, "register-email", 3, 60 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many registration attempts for this email. Try again later." }, { status: 429 });
    }

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return Response.json({ ok: false, error: "An account already exists for this email. Please sign in." }, { status: 409 });

    const code = generateOTP();
    const passwordHash = await bcrypt.hash(password, 12);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(pendingRegistrations).values({
      email, passwordHash, firstName, lastName, phone: phone || null,
      otpCode: hashOTP(code, email, "registration"), attempts: 0, expiresAt,
    }).onConflictDoUpdate({
      target: pendingRegistrations.email,
      set: { passwordHash, firstName, lastName, phone: phone || null,
        otpCode: hashOTP(code, email, "registration"), attempts: 0, expiresAt, createdAt: new Date() },
    });

    const delivery = await sendOtpEmail({ to: email, name: firstName, code, type: "register", expiresMinutes: 10 });
    if (!delivery.ok) {
      await db.delete(pendingRegistrations).where(eq(pendingRegistrations.email, email));
      return Response.json({ ok: false, error: "We could not deliver your verification email. Please try again later." }, { status: 503 });
    }

    return Response.json({ ok: true, requiresVerification: true, email, emailSent: true, expiresAt });
  } catch (error) {
    console.error("[REGISTER] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Registration could not be completed. Please try again." }, { status: 503 });
  }
}
