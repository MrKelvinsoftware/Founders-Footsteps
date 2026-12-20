import { clearSessionCookie } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return originFailure();
  await clearSessionCookie();
  return Response.json({ ok: true });
}
