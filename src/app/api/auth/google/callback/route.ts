import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { setSessionCookie } from "@/lib/session";
import { toSafeUser } from "@/lib/auth";
import { sendInboxMessage } from "@/lib/inbox";
import { sendEmail } from "@/lib/email";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google/callback
 *
 * Handles the OAuth 2.0 authorization code redirect from Google.
 * Flow:
 *  1. Exchange the authorization code for an access token.
 *  2. Fetch the user's Google profile (email, name, picture).
 *  3. Find or create the user in the database.
 *  4. Set a session cookie.
 *  5. Redirect to the originally requested page.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code  = searchParams.get("code");
  const state = searchParams.get("state"); // the `next` URL encoded as state
  const error = searchParams.get("error");

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://founders-footsteps.vercel.app";
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  // ── User cancelled or Google returned an error ───────────────
  if (error || !code) {
    return Response.redirect(`${baseUrl}/auth/signin?error=google_cancelled`);
  }

  try {
    // ── 1. Exchange code for tokens ───────────────────────────────
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id:     process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri:  redirectUri,
        grant_type:    "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json() as {
      access_token?: string;
      id_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("[GOOGLE AUTH] Token exchange failed:", tokenData.error_description || tokenData.error);
      return Response.redirect(`${baseUrl}/auth/signin?error=google_token_failed`);
    }

    // ── 2. Fetch user profile from Google ─────────────────────────
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = await profileRes.json() as {
      id: string;
      email: string;
      name?: string;
      given_name?: string;
      family_name?: string;
      picture?: string;
      verified_email?: boolean;
    };

    if (!profile.email) {
      console.error("[GOOGLE AUTH] No email returned from Google");
      return Response.redirect(`${baseUrl}/auth/signin?error=google_no_email`);
    }

    const email = profile.email.toLowerCase().trim();
    const firstName = profile.given_name || profile.name?.split(" ")[0] || "User";
    const lastName  = profile.family_name || profile.name?.split(" ").slice(1).join(" ") || "";

    // ── 3. Find or create user ────────────────────────────────────
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    let dbUser: typeof users.$inferSelect;

    if (existing) {
      // User exists — update their name if it was empty (e.g. registered via Google now)
      if (!existing.firstName && firstName) {
        const [updated] = await db
          .update(users)
          .set({ firstName, lastName, emailVerified: true, updatedAt: new Date() })
          .where(eq(users.id, existing.id))
          .returning();
        dbUser = updated;
      } else {
        // Always mark email as verified when signing in via Google
        if (!existing.emailVerified) {
          await db.update(users).set({ emailVerified: true, updatedAt: new Date() }).where(eq(users.id, existing.id));
        }
        dbUser = existing;
      }
    } else {
      // ── New user — create account automatically ────────────────
      const [created] = await db
        .insert(users)
        .values({
          email,
          firstName,
          lastName,
          passwordHash: null, // Google users have no password
          role: "customer",
          emailVerified: true, // Google already verified the email
        })
        .returning();

      dbUser = created;

      // Send welcome inbox message
      try {
        await sendInboxMessage({
          userId: created.id,
          title: "Welcome to Founders & Footsteps!",
          message: `Hi ${firstName}! Welcome — your account was created with Google Sign-In. You can now book services, place orders, and track everything from your account.`,
          type: "welcome",
          priority: "normal",
        });
      } catch { /* non-critical */ }

      // Send welcome email
      try {
        await sendEmail({
          to: email,
          subject: "Welcome to Founders & Footsteps",
          html: `<p>Hi ${firstName},</p><p>Your Founders &amp; Footsteps account has been created using Google Sign-In.</p><p>You can now book services, shop the marketplace, and track orders at <a href="${baseUrl}">${baseUrl}</a>.</p><p>Founders &amp; Footsteps Team</p>`,
        });
      } catch { /* non-critical */ }
    }

    // ── 4. Set session cookie ─────────────────────────────────────
    const safeUser = toSafeUser(dbUser);
    await setSessionCookie(safeUser);

    // ── 5. Redirect to original destination ──────────────────────
    const next = state ? decodeURIComponent(state) : "/";
    // Sanitize redirect — only allow relative paths on our domain
    const safePath = next.startsWith("/") && !next.startsWith("//") ? next : "/";

    return Response.redirect(`${baseUrl}${safePath}`);
  } catch (err) {
    console.error("[GOOGLE AUTH] Callback error:", err);
    return Response.redirect(`${baseUrl}/auth/signin?error=google_server_error`);
  }
}
