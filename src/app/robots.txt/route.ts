export function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const hasProductionDomain = Boolean(siteUrl && /^https:\/\//i.test(siteUrl));
  const body = hasProductionDomain
    ? `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /auth/\nDisallow: /cart\nDisallow: /favorites\nDisallow: /track\nDisallow: /account\n\nSitemap: ${siteUrl!.replace(/\/$/, "")}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
