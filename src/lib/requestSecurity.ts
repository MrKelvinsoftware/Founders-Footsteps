/** Same-origin protection for cookie-authenticated state-changing requests. */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  if (!origin) return process.env.NODE_ENV !== "production";

  try {
    const supplied = new URL(origin).origin;
    const configured = process.env.NEXT_PUBLIC_SITE_URL;
    if (configured) return supplied === new URL(configured).origin;
    return supplied === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function originFailure(): Response {
  return Response.json({ ok: false, error: "Request origin could not be verified." }, { status: 403 });
}

export function safeJsonObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
