import { db } from "@/db";
import { users, otpCodes } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { sendOtpEmail } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

function gen6() { return Math.floor(100000 + Math.random() * 900000).toString(); }

export async function POST(req: Request) {
  try {
    // Rate limit OTP sending: max 5 per IP per 10 minutes
    const ip = getClientIp(req);
    if (rateLimit(ip, "send-otp", 5, 10 * 60 * 1000)) {
      return Response.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
    }

    const { email, type } = await req.json();
    if (!email || !type) return Response.json({ error: "email and type required" }, { status: 400 });
    const e = email.toLowerCase().trim();

    let userId: string | undefined;
    if (type === "password_reset") {
      const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, e)).limit(1);
      // Don't reveal if user exists
      if (!u) return Response.json({ success: true, message: "If that email is registered, a code has been sent." });
      userId = u.id;
    }

    // Invalidate old codes
    await db.update(otpCodes).set({ usedAt: new Date() })
      .where(and(eq(otpCodes.email, e), eq(otpCodes.type, type), isNull(otpCodes.usedAt)));

    const code = gen6();
    const exp = new Date(Date.now() + 10 * 60000);
    await db.insert(otpCodes).values({ userId: userId || null, email: e, code, type, expiresAt: exp });

    const emailType = type === "password_reset" ? "reset" : type === "login" ? "login" : "register";
    const { ok: sent } = await sendOtpEmail({ to: e, name: e.split("@")[0], code, type: emailType as "register" | "reset" | "login", expiresMinutes: 10 });

    return Response.json({ success: true, emailSent: sent, expiresAt: exp });
  } catch (e) {
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
