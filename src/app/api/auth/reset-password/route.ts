import { db } from "@/db";
import { users, otpCodes } from "@/db/schema";
import { eq, and, gt, isNull } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { email, code, newPassword } = await req.json();
    if (!email || !code || !newPassword) return Response.json({ ok: false, error: "All fields required" }, { status: 400 });
    if (newPassword.length < 8) return Response.json({ ok: false, error: "Password min 8 chars" }, { status: 400 });
    if (!/^\d{6}$/.test(code)) return Response.json({ ok: false, error: "Invalid code format" }, { status: 400 });

    const e = email.toLowerCase().trim();
    const [otp] = await db.select().from(otpCodes).where(
      and(eq(otpCodes.email, e), eq(otpCodes.code, code), eq(otpCodes.type, "password_reset"),
        gt(otpCodes.expiresAt, new Date()), isNull(otpCodes.usedAt))
    ).limit(1);

    if (!otp) return Response.json({ ok: false, error: "Invalid or expired code" }, { status: 400 });

    await db.update(otpCodes).set({ usedAt: new Date() }).where(eq(otpCodes.id, otp.id));
    const hash = await bcrypt.hash(newPassword, 12);
    await db.update(users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(users.email, e));

    return Response.json({ ok: true, message: "Password updated. You can now sign in." });
  } catch (e) {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
