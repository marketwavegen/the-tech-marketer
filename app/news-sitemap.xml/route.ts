// Google News sitemap. WordPress (Rank Math) serves none (checked 2026-12-01: /news-sitemap.xml is a 404 there),
// so this app builds it: posts from the last 2 days, white papers excluded (sponsored lead-gen, not news).
import { cacheLife } from "next/cache";
import { WP } from "@/lib/wp";

type Row = { slug: string; date_gmt: string; title: { rendered: string }; categories: number[] };

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
function decode(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function buildXml(sinceHour: string) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 600 }); // 5 minutes
  const api = `${WP}/wp-json/wp/v2`;
  const wpCat = await fetch(`${api}/categories?slug=white-paper&_fields=id`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const wpId: number = wpCat?.[0]?.id ?? -1;
  const r = await fetch(`${api}/posts?after=${encodeURIComponent(sinceHour)}&per_page=100&orderby=date&order=desc&_fields=slug,date_gmt,title,categories`);
  if (!r.ok) throw new Error(`WordPress ${r.status}`);
  const rows = ((await r.json()) as Row[]).filter((p) => !p.categories.includes(wpId));
  const items = rows
    .map(
      (p) => `  <url>
    <loc>${esc(`${WP}/${p.slug}/`)}</loc>
    <news:news>
      <news:publication><news:name>The Tech Marketer</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${p.date_gmt.slice(0, 19)}Z</news:publication_date>
      <news:title>${esc(decode(p.title.rendered))}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${items}\n</urlset>\n`;
}

export async function GET() {
  // Round the cut-off to the hour so the cache key is stable.
  const since = new Date(Date.now() - 2 * 24 * 3600 * 1000);
  since.setUTCMinutes(0, 0, 0);
  try {
    const xml = await buildXml(since.toISOString().slice(0, 19));
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=UTF-8", "Cache-Control": "public, max-age=300, s-maxage=300" } });
  } catch {
    return new Response("News sitemap unavailable", { status: 503, headers: { "Retry-After": "60" } });
  }
}
