import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/session";
import { normalizeBranding, hasFullLogo } from "@/lib/branding";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";

const SLUG = "site-branding";

export async function GET() {
  // GET is public — Navigation and Footer read branding to display logo/name
  try {
    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, SLUG))
      .limit(1);

    // normalizeBranding enforces the single-logo rule so legacy rows that
    // accidentally stored the same image in both `logo` and `logoMark`
    // stop producing duplicate brand images in the UI.
    const data = row?.content
      ? normalizeBranding(row.content as Record<string, unknown>)
      : null;

    return Response.json({ ok: true, data });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await req.text();
    if (raw.length > 100_000) return Response.json({ ok: false, error: "Branding payload is too large. Upload logo files to managed storage." }, { status: 413 });
    const body = JSON.parse(raw);

    // Enforce the single-logo rule before persisting: a full logo always
    // supersedes the mark, so the admin can never save a duplicate pair.
    const content = normalizeBranding(body as Record<string, unknown>);

    const [existing] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, SLUG))
      .limit(1);

    if (existing) {
      await db
        .update(cmsContent)
        .set({ content, updatedAt: new Date() })
        .where(eq(cmsContent.slug, SLUG));
    } else {
      await db.insert(cmsContent).values({
        slug: SLUG,
        title: "Site Branding",
        content,
        isPublished: true,
      });
    }
    return Response.json({ ok: true, data: content });
  } catch {
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// Re-exported for convenience so admin UI and API share one rule.
export { hasFullLogo };
