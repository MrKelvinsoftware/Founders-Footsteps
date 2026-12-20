import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/db";
import { sql } from "drizzle-orm";

/**
 * Database-backed fixed-window limiter. Unlike a module-level Map, this is
 * shared by all serverless instances and survives cold starts. The migration
 * in drizzle/0001_production_hardening.sql must be applied before deployment.
 */
export async function rateLimit(
  identifier: string,
  action: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  const digest = createHash("sha256")
    .update(`${action}:${identifier.trim().toLowerCase()}`)
    .digest("hex");
  const key = `${action}:${digest}`;
  const window = Math.max(1_000, Math.min(windowMs, 24 * 60 * 60 * 1000));

  const result = await db.execute(sql`
    INSERT INTO rate_limit_buckets (key, count, reset_at, updated_at)
    VALUES (${key}, 1, now() + (${window} * interval '1 millisecond'), now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN rate_limit_buckets.reset_at <= now() THEN 1
        ELSE rate_limit_buckets.count + 1
      END,
      reset_at = CASE
        WHEN rate_limit_buckets.reset_at <= now()
          THEN now() + (${window} * interval '1 millisecond')
        ELSE rate_limit_buckets.reset_at
      END,
      updated_at = now()
    RETURNING count
  `);

  const rows = (result as unknown as { rows?: Array<{ count: number }> }).rows ?? [];
  const count = Number(rows[0]?.count ?? 0);
  if (count > max) return true;

  // Opportunistic cleanup; never run a table-wide delete on every request.
  if (count === 1 && Math.random() < 0.01) {
    await db.execute(sql`DELETE FROM rate_limit_buckets WHERE reset_at < now() - interval '2 days'`);
  }
  return false;
}

/**
 * Use the platform-provided client IP header where available. Do not trust a
 * request-body IP value. Vercel sets x-forwarded-for at the edge.
 */
export function getClientIp(req: Request): string {
  const direct = req.headers.get("x-real-ip") || req.headers.get("x-vercel-forwarded-for");
  if (direct) return direct.split(",")[0].trim().slice(0, 80);
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 80);
  return "unknown";
}
