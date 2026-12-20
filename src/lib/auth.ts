import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or, sql } from "drizzle-orm";

// ─────────────────────────────────────────────
// Admin account config — credentials come ONLY from environment variables.
// The actual password is never stored in source code. If the env vars are
// missing the admin login is simply disabled (no weak fallbacks shipped).
// ─────────────────────────────────────────────
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "")
  .toLowerCase()
  .trim();

/** Returns the configured admin password, or null when unset/too weak. */
function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.trim().length < 6) return null;
  return pw;
}

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
export type SafeUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: "customer" | "admin" | "staff";
  emailVerified: boolean;
};

const VALID_ROLES = ["customer", "admin", "staff"] as const;
type ValidRole = (typeof VALID_ROLES)[number];

function isValidRole(r: unknown): r is ValidRole {
  return VALID_ROLES.includes(r as ValidRole);
}

export function toSafeUser(row: typeof users.$inferSelect): SafeUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName ?? "",
    lastName: row.lastName ?? "",
    phone: row.phone ?? null,
    role: isValidRole(row.role) ? row.role : "customer",
    emailVerified: row.emailVerified ?? false,
  };
}

// ─────────────────────────────────────────────
// Ensure the admin account exists AND stays in sync with the env-provided
// password. Safe to call on every login attempt (idempotent + self-healing):
//   • If the admin row is missing → create it with the env password.
//   • If it exists but the stored hash no longer matches the env password
//     (e.g. you rotated ADMIN_PASSWORD) → re-hash and update automatically.
//   • If env vars are not set → admin login is disabled, logged once.
// ─────────────────────────────────────────────
export async function syncAdminAccount(): Promise<void> {
  if (!ADMIN_EMAIL) {
    console.error(
      "[AUTH] ADMIN_EMAIL env var is not set — admin login is disabled."
    );
    return;
  }

  const adminPassword = getAdminPassword();
  if (!adminPassword) {
    console.error(
      "[AUTH] ADMIN_PASSWORD env var is not set or is shorter than 6 characters — admin login is disabled."
    );
    return;
  }

  const existing = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, ADMIN_EMAIL))
    .limit(1);

  // ── Create the admin account if it doesn't exist ────────────────
  if (existing.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await db.insert(users).values({
      email: ADMIN_EMAIL,
      passwordHash,
      firstName: "Admin",
      lastName: "",
      role: "admin",
      emailVerified: true,
    });
    return;
  }

  // ── Self-heal: re-hash when the env password no longer matches ───
  const storedHash = existing[0].passwordHash;
  const matches = storedHash
    ? await bcrypt.compare(adminPassword, storedHash)
    : false;

  if (!matches) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await db
      .update(users)
      .set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date() })
      .where(eq(users.id, existing[0].id));
  }
}

// ─────────────────────────────────────────────
// Lookups
// ─────────────────────────────────────────────

/** Find a user by email (case-insensitive). */
export async function findUserByEmail(
  email: string
): Promise<(typeof users.$inferSelect) | null> {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase().trim()))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Find a user by email OR phone.
 * Used by the login route so customers can sign in with either identifier.
 */
export async function findUserByEmailOrPhone(
  identifier: string
): Promise<(typeof users.$inferSelect) | null> {
  const value = identifier.trim();
  const rows = await db
    .select()
    .from(users)
    .where(
      or(
        eq(users.email, value.toLowerCase()),
        eq(users.phone, value)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

// ─────────────────────────────────────────────
// Password helpers
// ─────────────────────────────────────────────

export async function verifyPassword(
  plain: string,
  hash: string | null | undefined
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

// ─────────────────────────────────────────────
// User creation
// ─────────────────────────────────────────────

export async function createUser(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}): Promise<SafeUser> {
  const passwordHash = await hashPassword(data.password);
  const [row] = await db
    .insert(users)
    .values({
      email: data.email.toLowerCase().trim(),
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone ?? null,
      role: "customer",
      emailVerified: false,
    })
    .returning();
  return toSafeUser(row);
}
