import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { setSessionCookie } from "@/lib/session";
import { toSafeUser } from "@/lib/auth";
import { sendInboxMessage } from "@/lib/inbox";
import { sendEmail, getPublicSiteUrl, escapeHtml } from "@/lib/email";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getSecret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET is not configured");
  return value;
}

function verifyState(value: string, cookieValue: string | undefined): { next: string } | null {
  if (!cookieValue || cookieValue !== value) return null;
  const separator = value.lastIndexOf(".");
  if (separator < 1) return null;
  const payload = value.slice(0, separator);
  const supplied = Buffer.from(value.slice(separator + 1));
  const expected = Buffer.from(createHmac("sha256", getSecret()).update(payload).digest("base64url"));
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { next?: string; expiresAt?: number };
    if (!Number.isFinite(parsed.expiresAt) || (parsed.expiresAt as number) <= Date.now()) return null;
    const next = typeof parsed.next === "string" && parsed.next.startsWith("/") && !parsed.next.startsWith("//") && !parsed.next.includes("\\") ? parsed.next : "/";
    return { next: next.slice(0, 500) };
  } catch { return null; }
}

export async function GET(req: NextRequest) {
  const baseUrl = getPublicSiteUrl() || req.nextUrl.origin;
  const signInUrl = (error: string) => new URL(`/auth/signin?error=${encodeURIComponent(error)}`, baseUrl);
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const cookieState = req.cookies.get("ff_google_state")?.value;
  const stateData = verifyState(state, cookieState);

  const fail = (reason: string) => {
    const response = NextResponse.redirect(signInUrl(reason));
    response.cookies.delete("ff_google_state");
    return response;
  };

  if (!stateData) return fail("google_state_invalid");
  if (req.nextUrl.searchParams.get("error") || !code) return fail("google_cancelled");

  try {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) return fail("google_unavailable");
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
      signal: AbortSignal.timeout(12_000),
    });
    const tokenData = await tokenRes.json() as { access_token?: string; error?: string };
    if (!tokenRes.ok || !tokenData.access_token) return fail("google_token_failed");

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(12_000),
    });
    if (!profileRes.ok) return fail("google_profile_failed");
    const profile = await profileRes.json() as { sub?: string; email?: string; email_verified?: boolean; given_name?: string; family_name?: string; name?: string };
    if (!profile.email || profile.email_verified !== true || !profile.sub) return fail("google_email_unverified");

    const email = profile.email.trim().toLowerCase();
    const firstName = (profile.given_name || profile.name?.split(" ")[0] || "Customer").slice(0, 80);
    const lastName = (profile.family_name || profile.name?.split(" ").slice(1).join(" ") || "").slice(0, 80);
    let [dbUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!dbUser) {
      [dbUser] = await db.insert(users).values({
        email, firstName, lastName, passwordHash: null, role: "customer", emailVerified: true,
      }).onConflictDoNothing({ target: users.email }).returning();
      if (!dbUser) [dbUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!dbUser) return fail("google_account_failed");
      void sendInboxMessage({ userId: dbUser.id, title: "Welcome to Founders & Footsteps", message: "Your account has been created with Google sign-in.", type: "welcome", priority: "normal" }).catch(() => undefined);
      const site = getPublicSiteUrl();
      void sendEmail({ to: email, subject: "Welcome to Founders & Footsteps", html: `<p>Hello ${escapeHtml(firstName)},</p><p>Your account has been created.</p>${site ? `<p><a href="${escapeHtml(site)}">Visit Founders &amp; Footsteps</a></p>` : ""}` }).catch(() => undefined);
    } else if (!dbUser.emailVerified) {
      [dbUser] = await db.update(users).set({ emailVerified: true, updatedAt: new Date() }).where(eq(users.id, dbUser.id)).returning();
    }

    await setSessionCookie(toSafeUser(dbUser));
    const response = NextResponse.redirect(new URL(stateData.next, baseUrl));
    response.cookies.delete("ff_google_state");
    return response;
  } catch (error) {
    console.error("[GOOGLE AUTH] Callback failed:", error instanceof Error ? error.message : "unknown error");
    return fail("google_server_error");
  }
}
