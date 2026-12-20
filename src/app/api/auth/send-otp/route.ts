import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendEmailOTP } from "@/lib/otp";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    const body = await req.json() as { email?: string; type?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const type = body.type;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["email_verification", "password_reset", "login"].includes(type ?? "")) {
      return Response.json({ ok: false, error: "Enter a valid email address and verification type." }, { status: 400 });
    }

    if (await rateLimit(getClientIp(req), "otp-send-ip", 5, 10 * 60 * 1000) ||
        await rateLimit(email, "otp-send-email", 3, 10 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many requests. Please wait before requesting another code." }, { status: 429 });
    }

    const [user] = await db.select({ id: users.id, emailVerified: users.emailVerified })
      .from(users).where(eq(users.email, email)).limit(1);

    // Keep responses generic for account-recovery flows to prevent enumeration.
    if (!user) return Response.json({ ok: true, message: "If the account is eligible, a verification email will be sent." });
    if (type === "email_verification" && user.emailVerified) {
      return Response.json({ ok: true, message: "This email is already verified." });
    }
    if (type === "email_verification" && !user.emailVerified) {
      const sent = await sendEmailOTP(email, "email_verification", user.id);
      return sent.success
        ? Response.json({ ok: true, emailSent: true, expiresAt: sent.expiresAt })
        : Response.json({ ok: false, error: sent.message }, { status: 503 });
    }
    if (type === "password_reset" || type === "login") {
      const sent = await sendEmailOTP(email, type, user.id);
      return sent.success
        ? Response.json({ ok: true, emailSent: true, expiresAt: sent.expiresAt })
        : Response.json({ ok: false, error: sent.message }, { status: 503 });
    }
    return Response.json({ ok: true, message: "If the account is eligible, a verification email will be sent." });
  } catch (error) {
    console.error("[AUTH OTP] Request failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Unable to process the request right now." }, { status: 503 });
  }
}
