// Rank Math SEO head for a post, so titles, canonicals, Open Graph and schema match the live site exactly.
// /wp-json/rankmath/v1/getHead is NOT public on thetechmarketer.com (404, checked 2026-12-01), so this reads the
// <head> of the live WordPress page and keeps only what Rank Math wrote. Returns null on any failure.
// To switch to the REST endpoint later, enable Rank Math > General Settings > Others > Headless support and change
// fetchHead() only.
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";

const LIVE = process.env.WP_URL ?? "https://thetechmarketer.com"; // where the head is read from
const SITE = (process.env.SITE_URL ?? LIVE).replace(/\/$/, ""); // domain written into the output

export type RankMathHead = {
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  openGraph: Record<string, string | string[]>; // keys without the "og:" prefix; image/image:* repeat as arrays
  twitter: Record<string, string>; // keys without the "twitter:" prefix
  jsonLd: unknown[]; // parsed Rank Math schema blocks (only <script class="rank-math-schema">)
};

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}

// Swap the live origin for SITE in a string, in both plain and JSON-escaped form. No-op when they are equal.
function swap(s: string) {
  return LIVE === SITE ? s : s.split(LIVE).join(SITE);
}
function swapDeep<T>(v: T): T {
  if (LIVE === SITE) return v;
  if (typeof v === "string") return swap(v) as T;
  if (Array.isArray(v)) return v.map(swapDeep) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swapDeep(x)])) as T;
  return v;
}

function attrs(tag: string) {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? "");
  return out;
}

function parseHead(html: string): RankMathHead | null {
  const end = html.search(/<\/head>/i);
  const head = end > 0 ? html.slice(0, end) : html;
  const title = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const openGraph: RankMathHead["openGraph"] = {};
  const twitter: RankMathHead["twitter"] = {};
  let description: string | null = null;
  let robots: string | null = null;
  let canonical: string | null = null;
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = a.property ?? a.name;
    const val = a.content;
    if (!key || val === undefined) continue;
    if (key === "description") description = val;
    else if (key === "robots") robots = val;
    else if (key.startsWith("og:")) {
      const k = key.slice(3);
      const prev = openGraph[k];
      openGraph[k] = prev === undefined ? val : Array.isArray(prev) ? [...prev, val] : [prev, val];
    } else if (key.startsWith("twitter:")) twitter[key.slice(8)] = val;
  }
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    if (a.rel === "canonical" && a.href) canonical = a.href;
  }
  const jsonLd: unknown[] = [];
  for (const m of head.matchAll(/<script\b[^>]*class=["'][^"']*rank-math-schema[^"']*["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      jsonLd.push(JSON.parse(m[1]));
    } catch {
      /* skip a malformed block */
    }
  }
  if (!title && !canonical && !description) return null; // not a real head (error page, login wall)
  return swapDeep({
    title: title ? decode(title).trim() : null,
    description,
    canonical,
    robots,
    openGraph,
    twitter,
    jsonLd,
  });
}

async function fetchHead(path: string): Promise<RankMathHead | null> {
  try {
    const res = await fetch(`${LIVE}${path}`, { headers: { Accept: "text/html", "User-Agent": "TTM-Frontend/1.0 (+head-reader)" }, redirect: "manual" });
    if (res.status !== 200) return null;
    return parseHead(await res.text());
  } catch {
    return null;
  }
}

// path: "/post-slug/" (leading and trailing slash, as the live URL).
export async function getRankMathHead(path: string): Promise<RankMathHead | null> {
  "use cache";
  cacheLife("article");
  cacheTag("wp");
  if (!/^\/[A-Za-z0-9\-_%/]*$/.test(path)) return null;
  return fetchHead(path);
}

// Convenience for generateMetadata: maps the head onto Next's Metadata. Returns {} for null so callers can spread it.
export function rankMathMetadata(h: RankMathHead | null): Metadata {
  if (!h) return {};
  const og = h.openGraph;
  const one = (k: string) => (Array.isArray(og[k]) ? (og[k] as string[])[0] : (og[k] as string | undefined));
  const images = ([] as string[]).concat((og.image as string | string[] | undefined) ?? []);
  const idx = h.robots ? h.robots.toLowerCase() : "";
  return {
    title: { absolute: h.title ?? undefined } as Metadata["title"],
    description: h.description ?? undefined,
    alternates: h.canonical ? { canonical: h.canonical } : undefined,
    robots: idx ? { index: !idx.includes("noindex"), follow: !idx.includes("nofollow") } : undefined,
    openGraph: {
      type: (one("type") as "article" | "website") ?? "article",
      title: one("title"),
      description: one("description"),
      url: one("url"),
      siteName: one("site_name"),
      locale: one("locale"),
      images: images.map((url) => ({ url })),
    },
    twitter: {
      card: (h.twitter.card as "summary_large_image") ?? "summary_large_image",
      title: h.twitter.title,
      description: h.twitter.description,
      images: h.twitter.image ? [h.twitter.image] : undefined,
    },
  };
}
