import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendOtpEmail } from "@/lib/email";

function gen6() { return Math.floor(100000 + Math.random() * 900000).toString(); }

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) return Response.json({ ok: false, error: "Email required" }, { status: 400 });
    const e = email.toLowerCase().trim();

    const [u] = await db.select().from(users).where(eq(users.email, e)).limit(1);
    if (u) return Response.json({ ok: false, error: "Account exists — please sign in" }, { status: 409 });

    const [pr] = await db.select().from(pendingRegistrations).where(eq(pendingRegistrations.email, e)).limit(1);
    if (!pr) return Response.json({ ok: false, error: "No pending registration — start again" }, { status: 404 });

    const code = gen6();
    await db.update(pendingRegistrations)
      .set({ otpCode: code, expiresAt: new Date(Date.now() + 15 * 60000) })
      .where(eq(pendingRegistrations.id, pr.id));

    const { ok: sent } = await sendOtpEmail({ to: e, name: pr.firstName, code, type: "register", expiresMinutes: 15 });
    return Response.json({ ok: true, emailSent: sent });
  } catch (e) {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
