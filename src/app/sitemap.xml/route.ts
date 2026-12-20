export const dynamic = "force-dynamic";

function canonicalBase(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try { const url = new URL(configured); return url.origin; } catch { return null; }
  }
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return null;
}

const publicRoutes = [
  ["/", "1.0", "weekly"],
  ["/marketplace", "0.9", "daily"],
  ["/about", "0.6", "monthly"],
  ["/contact", "0.6", "monthly"],
  ["/faq", "0.5", "monthly"],
  ["/help", "0.5", "monthly"],
  ["/returns", "0.5", "monthly"],
  ["/privacy", "0.3", "yearly"],
  ["/terms", "0.3", "yearly"],
];

export function GET() {
  const base = canonicalBase();
  const urls = base ? publicRoutes.map(([path, priority, freq]) => `  <url><loc>${base}${path}</loc><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`).join("\n") : "";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
