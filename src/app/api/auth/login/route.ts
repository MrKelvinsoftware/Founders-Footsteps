import {
  syncAdminAccount,
  findUserByEmailOrPhone,
  verifyPassword,
  toSafeUser,
} from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  try {
    const ip = getClientIp(req);
    if (await rateLimit(ip, "login-ip", 10, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many login attempts. Please wait 15 minutes." }, { status: 429, headers: { "Retry-After": "900" } });
    }

    const body = await req.json() as { email?: string; password?: string };
    const identifier = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!identifier || !password || identifier.length > 254 || password.length > 128) {
      return Response.json({ ok: false, error: "Email/phone and password are required." }, { status: 400 });
    }
    if (await rateLimit(identifier.toLowerCase(), "login-identifier", 8, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many login attempts. Please wait before trying again." }, { status: 429 });
    }

    await syncAdminAccount();
    const user = await findUserByEmailOrPhone(identifier);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json({ ok: false, error: "Invalid email/phone or password." }, { status: 401 });
    }
    if (!user.emailVerified) {
      return Response.json({ ok: false, error: "Please verify your email address before signing in." }, { status: 403 });
    }

    const safeUser = toSafeUser(user);
    await setSessionCookie(safeUser);
    return Response.json({ ok: true, data: safeUser });
  } catch (error) {
    console.error("[AUTH] Login failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
}
