import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { SafeUser } from "./auth";
import { toSafeUser } from "./auth";

export const SESSION_COOKIE = "ff_session";

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

function signSession(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function verifySession(value: string): { userId: string; email: string; sessionVersion: number } | null {
  const separator = value.lastIndexOf(".");
  if (separator < 1) return null;
  const payload = value.slice(0, separator);
  const supplied = value.slice(separator + 1);
  const expected = signSession(payload);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId?: string; email?: string; issuedAt?: number; expiresAt?: number; sessionVersion?: number;
    };
    const now = Date.now();
    if (!parsed.userId || !parsed.email || !Number.isSafeInteger(parsed.sessionVersion) || !Number.isFinite(parsed.issuedAt) || !Number.isFinite(parsed.expiresAt)) return null;
    if ((parsed.issuedAt as number) > now + 60_000 || (parsed.expiresAt as number) <= now) return null;
    if ((parsed.expiresAt as number) - (parsed.issuedAt as number) > 7 * 24 * 60 * 60 * 1000) return null;
    return { userId: parsed.userId, email: parsed.email, sessionVersion: parsed.sessionVersion as number };
  } catch { return null; }
}

// ─────────────────────────────────────────────
// Set / clear session cookie (httpOnly, secure)
// ─────────────────────────────────────────────

export async function setSessionCookie(user: SafeUser): Promise<void> {
  const cookieStore = await cookies();
  const [stored] = await db.select({ sessionVersion: users.sessionVersion }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!stored) throw new Error("Cannot create a session for a missing account.");
  const issuedAt = Date.now();
  const payload = Buffer.from(JSON.stringify({ userId: user.id, email: user.email, sessionVersion: stored.sessionVersion, issuedAt, expiresAt: issuedAt + 7 * 24 * 60 * 60 * 1000 })).toString("base64url");
  cookieStore.set(SESSION_COOKIE, `${payload}.${signSession(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // 7-day session
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

// ─────────────────────────────────────────────
// Read & verify session from cookie
// ─────────────────────────────────────────────

export async function getSessionUser(): Promise<SafeUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE)?.value;
    if (!raw) return null;

    const session = verifySession(raw);
    if (!session) return null;
    const { userId, email, sessionVersion } = session;

    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!row) return null;
    if (row.email.toLowerCase() !== email.toLowerCase()) return null;
    if (row.sessionVersion !== sessionVersion) return null;

    return toSafeUser(row);
  } catch {
    return null;
  }
}

/** Returns the session user only if they have the admin role. */
export async function requireAdmin(): Promise<SafeUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;
  return user;
}
