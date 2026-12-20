import { verifyOTP } from "@/lib/otp";
import { sendWelcomeMessage } from "@/lib/inbox";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return originFailure();
  try {
    const body = await request.json() as { email?: string; code?: string; type?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const type = body.type;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code) ||
        !["email_verification", "password_reset", "login"].includes(type ?? "")) {
      return Response.json({ ok: false, error: "Enter a valid email, code and verification type." }, { status: 400 });
    }
    if (await rateLimit(getClientIp(request), "verify-otp-ip", 10, 15 * 60 * 1000) ||
        await rateLimit(email, "verify-otp-email", 8, 15 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many attempts. Please wait before trying again." }, { status: 429 });
    }

    const result = await verifyOTP(email, code, type as "email_verification" | "password_reset" | "login");
    if (!result.success) return Response.json({ ok: false, error: result.message }, { status: 400 });
    if (type === "email_verification" && result.userId) {
      await sendWelcomeMessage(result.userId, "there").catch(() => undefined);
    }
    return Response.json({ ok: true, message: result.message, userId: result.userId });
  } catch (error) {
    console.error("[VERIFY OTP] Failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: "Verification failed. Please try again." }, { status: 503 });
  }
}
