export const dynamic = "force-dynamic";

const BASE = "https://founders-footsteps.vercel.app";

const staticRoutes = [
  { url: "/", priority: "1.0", freq: "weekly" },
  { url: "/marketplace", priority: "0.9", freq: "daily" },
  { url: "/services/car-rental", priority: "0.8", freq: "weekly" },
  { url: "/services/construction", priority: "0.8", freq: "weekly" },
  { url: "/services/catering-events", priority: "0.8", freq: "weekly" },
  { url: "/services/travel-trips", priority: "0.8", freq: "weekly" },
  { url: "/services/salon-beauty", priority: "0.7", freq: "weekly" },
  { url: "/services/logistics", priority: "0.8", freq: "weekly" },
  { url: "/services/tech-repairs", priority: "0.8", freq: "weekly" },
  { url: "/services/graphic-design", priority: "0.7", freq: "weekly" },
  { url: "/about", priority: "0.6", freq: "monthly" },
  { url: "/contact", priority: "0.6", freq: "monthly" },
  { url: "/booking", priority: "0.7", freq: "weekly" },
  { url: "/track", priority: "0.5", freq: "weekly" },
  { url: "/cart", priority: "0.5", freq: "weekly" },
  { url: "/favorites", priority: "0.4", freq: "weekly" },
];

export function GET() {
  const now = new Date().toISOString().split("T")[0];

  const urls = staticRoutes
    .map(
      (r) =>
        `  <url>
    <loc>${BASE}${r.url}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${r.freq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
