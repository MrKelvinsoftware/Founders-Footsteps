import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/session";

// GET /api/admin/cms?slug=deals  — public read (so public pages can use data)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (!slug) {
      return Response.json({ ok: false, error: "slug is required" }, { status: 400 });
    }

    const [row] = await db
      .select()
      .from(cmsContent)
      .where(eq(cmsContent.slug, slug))
      .limit(1);

    return Response.json({ ok: true, data: row?.content ?? null });
  } catch (e) {
    console.error("[ADMIN CMS] GET error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/cms  — admin write
export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { slug, title, data } = body as {
      slug?: string;
      title?: string;
      data?: unknown;
    };

    if (!slug) {
      return Response.json({ ok: false, error: "slug is required" }, { status: 400 });
    }

    const [existing] = await db
      .select({ id: cmsContent.id })
      .from(cmsContent)
      .where(eq(cmsContent.slug, slug))
      .limit(1);

    if (existing) {
      await db
        .update(cmsContent)
        .set({ content: data, title: title ?? slug, updatedAt: new Date() })
        .where(eq(cmsContent.slug, slug));
    } else {
      await db.insert(cmsContent).values({
        slug,
        title: title ?? slug,
        content: data,
        isPublished: true,
      });
    }

    return Response.json({ ok: true });
  } catch (e) {
    console.error("[ADMIN CMS] POST error:", e);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
