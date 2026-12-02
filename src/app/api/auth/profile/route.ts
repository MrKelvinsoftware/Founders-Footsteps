import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser, setSessionCookie } from "@/lib/session";
import { hashPassword, verifyPassword, toSafeUser } from "@/lib/auth";

/**
 * GET /api/auth/profile — return the current user's profile
 * PUT /api/auth/profile — update firstName, lastName, phone
 * PATCH /api/auth/profile — change password (requires currentPassword)
 */

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  return Response.json({ ok: true, user });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { firstName, lastName, phone } = body as {
      firstName?: string;
      lastName?: string;
      phone?: string;
    };

    // Basic validation
    if (!firstName?.trim() || !lastName?.trim()) {
      return Response.json({ ok: false, error: "First and last name are required" }, { status: 400 });
    }

    const [updated] = await db
      .update(users)
      .set({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    if (!updated) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

    const safeUser = toSafeUser(updated);

    // Refresh the session cookie so the UI sees the new name immediately
    await setSessionCookie(safeUser);

    return Response.json({ ok: true, user: safeUser });
  } catch (e) {
    console.error("[PROFILE] PUT error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { currentPassword, newPassword } = body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      return Response.json({ ok: false, error: "currentPassword and newPassword are required" }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return Response.json({ ok: false, error: "New password must be at least 8 characters" }, { status: 400 });
    }

    // Fetch the current password hash
    const [row] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!row) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

    const valid = await verifyPassword(currentPassword, row.passwordHash);
    if (!valid) {
      return Response.json({ ok: false, error: "Current password is incorrect" }, { status: 403 });
    }

    const passwordHash = await hashPassword(newPassword);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    return Response.json({ ok: true, message: "Password updated successfully" });
  } catch (e) {
    console.error("[PROFILE] PATCH error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
