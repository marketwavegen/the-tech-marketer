// HANDOFF (2026-12-09): "Latest News" RSS boxes, same feeds as the old site's Feedzy widgets (The Verge + Wired).
// Read on the server, cached for hours; a feed error shows nothing (never breaks the page).
import { cacheLife } from "next/cache";

export type FeedItem = { title: string; link: string; image?: string; author?: string; summary: string };
export const FEEDS = { verge: "https://www.theverge.com/rss/index.xml", wired: "https://www.wired.com/feed/rss" } as const;

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#8217": "’", "#8216": "‘", "#8220": "“", "#8221": "”", "#8211": "–", "#8212": "—", "#8230": "…" };
const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+|#\d+);/gi, (m, e: string) => {
  if (ENT[e]) return ENT[e];
  if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  return m;
});
const cdata = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
const tag = (xml: string, name: string) => { const m = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i")); return m ? cdata(m[1]).trim() : ""; };
const text = (html: string, max: number) => { const t = decode(decode(html).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim(); return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, "") + " […]" : t; };
const safe = (u?: string) => (u && /^https:\/\//i.test(u) ? u : undefined);

export function parseFeed(xml: string, max: number): FeedItem[] {
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];
  const out: FeedItem[] = [];
  for (const b of blocks) {
    const title = text(tag(b, "title"), 200);
    const link = safe(b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i)?.[1] ?? b.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? tag(b, "link"));
    if (!title || !link) continue;
    const body = tag(b, "content") || tag(b, "content:encoded") || tag(b, "description") || tag(b, "summary");
    const image = safe(decode(b.match(/<media:thumbnail[^>]*url="([^"]+)"/i)?.[1] ?? b.match(/<media:content[^>]*url="([^"]+)"/i)?.[1] ?? decode(body).match(/<img[^>]+src="([^"]+)"/i)?.[1] ?? ""));
    const author = text(tag(tag(b, "author"), "name") || tag(b, "dc:creator") || tag(b, "author"), 60) || undefined;
    out.push({ title, link, image, author, summary: text(tag(b, "summary") || tag(b, "description") || body, 170) });
    if (out.length >= max) break;
  }
  return out;
}

export async function getFeed(url: string, max = 7): Promise<FeedItem[]> {
  "use cache";
  cacheLife("hours");
  try {
    const r = await fetch(url, { headers: { "User-Agent": "TheTechMarketer/1.0 (+https://thetechmarketer.com)" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    return parseFeed(await r.text(), max);
  } catch {
    return [];
  }
}
