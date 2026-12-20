import { randomBytes, createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET is not configured");
  return value;
}

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value.slice(0, 500);
}

export async function GET(request: NextRequest) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/auth/signin?error=google_unavailable", request.url));
  try {
    const base = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : request.nextUrl.origin;
    const nonce = randomBytes(32).toString("hex");
    const payload = Buffer.from(JSON.stringify({ nonce, next: safeNext(request.nextUrl.searchParams.get("next")), expiresAt: Date.now() + 10 * 60 * 1000 })).toString("base64url");
    const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
    const state = `${payload}.${signature}`;
    const redirectUri = `${base}/api/auth/google/callback`;
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("prompt", "select_account");
    const response = NextResponse.redirect(authUrl);
    response.cookies.set("ff_google_state", state, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/api/auth/google", maxAge: 10 * 60,
    });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/auth/signin?error=google_unavailable", request.url));
  }
}
