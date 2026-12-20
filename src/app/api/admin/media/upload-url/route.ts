import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/session";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { createImageUploadTarget } from "@/lib/objectStorage";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return originFailure();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  try {
    if (await rateLimit(getClientIp(request), "media-upload-ip", 30, 60 * 60 * 1000) ||
        await rateLimit(admin.id, "media-upload-admin", 60, 60 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Upload limit reached. Try again later." }, { status: 429 });
    }
    const body = await request.json() as { contentType?: string; size?: number };
    const contentType = typeof body.contentType === "string" ? body.contentType.toLowerCase() : "";
    const size = Number(body.size);
    const extension = ALLOWED[contentType];
    if (!extension || !Number.isSafeInteger(size) || size < 1 || size > MAX_BYTES) {
      return Response.json({ ok: false, error: "Choose a JPEG, PNG, WebP or AVIF image up to 8 MB." }, { status: 400 });
    }
    const target = createImageUploadTarget(contentType, extension);
    return Response.json({ ok: true, ...target, uploadId: randomUUID() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[MEDIA UPLOAD] URL generation failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Image upload is unavailable." }, { status: 503 });
  }
}
