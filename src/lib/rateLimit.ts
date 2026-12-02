/**
 * Simple in-memory rate limiter for API routes.
 * Works per Vercel serverless function instance (not globally distributed),
 * which is sufficient to prevent brute-force attacks on login endpoints.
 *
 * For distributed rate limiting across multiple instances, use Upstash Redis.
 *
 * Usage:
 *   const limited = await rateLimit(ip, "login", 5, 60000);
 *   if (limited) return Response.json({ error: "Too many attempts" }, { status: 429 });
 */

type RateLimitEntry = { count: number; resetAt: number };

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries periodically (every 5 minutes)
let lastCleanup = Date.now();
function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < 5 * 60 * 1000) return;
  lastCleanup = now;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt < now) store.delete(key);
  }
}

/**
 * Returns true if the request should be rate-limited (limit exceeded).
 *
 * @param identifier - IP address or user ID
 * @param action     - Namespace for the rate limit bucket (e.g. "login", "otp")
 * @param max        - Maximum requests allowed within the window
 * @param windowMs   - Window duration in milliseconds
 */
export function rateLimit(
  identifier: string,
  action: string,
  max: number,
  windowMs: number
): boolean {
  cleanup();

  const key = `${action}:${identifier}`;
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return false; // not limited
  }

  entry.count += 1;
  if (entry.count > max) {
    return true; // limited
  }

  return false;
}

/**
 * Extract the real client IP from request headers.
 * Vercel sets x-forwarded-for; fall back to a constant for local dev.
 */
export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "127.0.0.1";
}
