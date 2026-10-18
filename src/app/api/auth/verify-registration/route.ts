import { db } from "@/db";
import { users, pendingRegistrations } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { sendWelcomeMessage } from "@/lib/inbox";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, code } = body;

    if (!email || !code) {
      return Response.json({ ok: false, error: "Email and code required" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (!/^\d{6}$/.test(code)) {
      return Response.json({ ok: false, error: "Code must be 6 digits" }, { status: 400 });
    }

    const [pendingReg] = await db
      .select()
      .from(pendingRegistrations)
      .where(
        and(
          eq(pendingRegistrations.email, normalizedEmail),
          eq(pendingRegistrations.otpCode, code),
          gt(pendingRegistrations.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!pendingReg) {
      return Response.json({
        ok: false,
        error: "Invalid or expired code. Please request a new one.",
      }, { status: 400 });
    }

    // Check for duplicate
    const [existing] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing) {
      await db.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pendingReg.id));
      return Response.json({ ok: false, error: "Account already exists. Please sign in." }, { status: 409 });
    }

    // Create verified user
    const [newUser] = await db
      .insert(users)
      .values({
        email: pendingReg.email,
        passwordHash: pendingReg.passwordHash,
        firstName: pendingReg.firstName,
        lastName: pendingReg.lastName,
        phone: pendingReg.phone,
        role: "customer",
        emailVerified: true,
      })
      .returning();

    // Delete pending registration
    await db.delete(pendingRegistrations).where(eq(pendingRegistrations.id, pendingReg.id));

    // Send welcome email + in-app inbox message (both async, don't fail on error)
    Promise.all([
      sendWelcomeEmail({ to: newUser.email, name: pendingReg.firstName }).catch(e =>
        console.error("[VERIFY] Welcome email failed:", e)
      ),
      sendWelcomeMessage(newUser.id, pendingReg.firstName).catch(e =>
        console.error("[VERIFY] Welcome inbox failed:", e)
      ),
    ]).catch(() => {});

    return Response.json({
      ok: true,
      message: "Account created! You can now sign in.",
      data: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: newUser.role,
      },
    });
  } catch (e) {
    console.error("[VERIFY-REGISTRATION]", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
