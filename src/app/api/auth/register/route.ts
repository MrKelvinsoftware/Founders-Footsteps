import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq, and, lt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { sendOtpEmail } from "@/lib/email";

function gen6() { return Math.floor(100000 + Math.random() * 900000).toString(); }

export async function POST(req: Request) {
  try {
    const { email, password, firstName, lastName, phone } = await req.json();
    if (!email || !password || !firstName || !lastName)
      return Response.json({ ok: false, error: "All fields required" }, { status: 400 });
    if (password.length < 8)
      return Response.json({ ok: false, error: "Password min 8 characters" }, { status: 400 });

    const e = email.toLowerCase().trim();
    const [ex] = await db.select().from(users).where(eq(users.email, e)).limit(1);
    if (ex) return Response.json({ ok: false, error: "Account already exists" }, { status: 409 });

    await db.delete(pendingRegistrations).where(
      and(eq(pendingRegistrations.email, e), lt(pendingRegistrations.expiresAt, new Date()))
    );
    await db.delete(pendingRegistrations).where(eq(pendingRegistrations.email, e));

    const code = gen6();
    const hash = await bcrypt.hash(password, 12);
    const exp = new Date(Date.now() + 15 * 60000);

    await db.insert(pendingRegistrations).values({
      email: e, passwordHash: hash, firstName, lastName, phone: phone || null,
      otpCode: code, expiresAt: exp,
    });

    const { ok: sent } = await sendOtpEmail({ to: e, name: firstName, code, type: "register", expiresMinutes: 15 });

    return Response.json({
      ok: true, requiresVerification: true, email: e, emailSent: sent,
      message: sent
        ? "Verification code sent to your email."
        : "Code created — email delivery failed. Call 0261404904 or WhatsApp for your code.",
    });
  } catch (e) {
    console.error("[REGISTER]", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
