import type { Metadata } from "next";
import { notFound } from "next/navigation";

/**
 * Catch-all for unmatched URLs.
 *
 * IMPORTANT: this route must call `notFound()`. It used to *render* a 404
 * screen while still responding with HTTP 200, which is a "soft 404":
 *
 *   • Google Search Console flags soft 404s and refuses to drop the dead URLs
 *     from the index, polluting crawl budget across the whole site.
 *   • Browsers/HTTP clients could not distinguish a real page from a miss, so
 *     link checkers, uptime monitors and scrapers all reported 200 OK.
 *   • Requests for missing static assets (/favicon.ico, stray .js, …) returned
 *     a full HTML document, masking genuine breakage.
 *
 * Rendering the branded screen is delegated to src/app/not-found.tsx, which
 * the framework serves with a correct 404 status.
 */
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default async function CatchAll({
  params,
}: {
  params: Promise<{ catchAll: string[] }>;
}) {
  // Read the path so the unmatched segments stay visible in server logs and
  // so the promise is consumed (Next 16 params are async), then hand off to
  // the shared not-found boundary for a genuine 404 response.
  const { catchAll } = await params;
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[404] /${(catchAll ?? []).join("/")}`);
  }
  notFound();
}
