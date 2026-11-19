// HANDOFF (2026-11-19): RSS builder: summary feed (title, link, date, category, 300-char excerpt). DONE: /feed/ and /category/[slug]/feed/. LEFT: author feeds, comments feed, Atom, image + dc:creator, cache headers (ETag), keep all existing feed URLs identical to WordPress.
import { Post, strip, primaryCategory } from "./wp";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Summary feed: title, link, date, category and a short excerpt, so feeds stay small and fast.
export function buildFeed(title: string, selfPath: string, posts: Post[]) {
  const base = "https://thetechmarketer.com";
  const items = posts.map((p) => `<item><title>${esc(strip(p.title.rendered, 200))}</title><link>${base}/${p.slug}/</link><guid isPermaLink="true">${base}/${p.slug}/</guid><pubDate>${new Date(p.date + "Z").toUTCString()}</pubDate>${primaryCategory(p) ? `<category>${esc(primaryCategory(p)!.name)}</category>` : ""}<description>${esc(strip(p.excerpt.rendered, 300))}</description></item>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(title)}</title><link>${base}</link><atom:link href="${base}${selfPath}" rel="self" type="application/rss+xml"/><description>Technology news, AI updates, marketing and business insights.</description><language>en-US</language>${items}</channel></rss>`;
}
