// HANDOFF (2026-11-19): WordPress REST fetchers (cached with 'use cache'). DONE: posts, pages, categories, white-paper helpers (isWhitePaper, postHref).
// HANDOFF (2026-11-19): LEFT: authors (REST returns only 'thetechmarketer'), Most Read (needs analytics data), search, draft preview, Rank Math SEO head (getHead) so titles/canonicals/schema match the live site exactly.
// HANDOFF (2026-11-19): WP_URL env var can point this at a staging WordPress.
import { cacheLife, cacheTag } from "next/cache";

// WordPress stays the CMS. Change this to a staging WP URL if needed.
export const WP = process.env.WP_URL ?? "https://thetechmarketer.com";
const API = `${WP}/wp-json/wp/v2`;

export type Term = { id: number; name: string; slug: string; count: number };
export type Post = {
  id: number;
  slug: string;
  date: string;
  date_gmt?: string;
  modified: string;
  modified_gmt?: string;
  tags?: number[];
  sticky?: boolean;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  categories: number[];
  _embedded?: {
    "wp:featuredmedia"?: {
      source_url: string;
      alt_text?: string;
      caption?: { rendered: string };
      media_details?: { width: number; height: number; sizes?: Record<string, { source_url: string; width: number; height: number }> };
    }[];
    "wp:term"?: Term[][];
    author?: { name: string; slug?: string }[];
  };
};

export const FIELDS = "id,slug,date,date_gmt,modified,modified_gmt,title,excerpt,content,categories,tags,sticky,_embedded,_links";

export async function wp<T>(path: string): Promise<{ data: T; total: number }> {
  // Network errors and 5xx throw: inside "use cache" a throw is not stored, so a WordPress hiccup keeps serving the last
  // good copy instead of caching an empty page. 4xx (e.g. a page number past the end) is a real "nothing here".
  const res = await fetch(`${API}${path}`);
  if (res.status >= 500) throw new Error(`WordPress ${res.status} for ${path}`);
  if (!res.ok) return { data: [] as unknown as T, total: 0 };
  return { data: (await res.json()) as T, total: Number(res.headers.get("x-wp-total") ?? 0) };
}

export async function getLatestPosts(perPage = 12, category?: number) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const cat = category ? `&categories=${category}` : "";
  const { data } = await wp<Post[]>(`/posts?per_page=${perPage}&_embed=1&_fields=${FIELDS}${cat}`);
  return data;
}

// One page of a category, plus the total from WordPress (for pagination).
export async function getCategoryPage(category: number, page = 1, perPage = 12) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const { data, total } = await wp<Post[]>(`/posts?per_page=${perPage}&page=${page}&categories=${category}&_embed=1&_fields=${FIELDS}`);
  return { posts: data, total, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getPostBySlug(slug: string) {
  "use cache";
  cacheLife("article");
  cacheTag("wp");
  const { data } = await wp<Post[]>(`/posts?slug=${encodeURIComponent(slug)}&_embed=1&_fields=${FIELDS}`);
  return data[0] ?? null;
}

export async function getPageBySlug(slug: string) {
  "use cache";
  cacheLife("article");
  cacheTag("wp");
  const { data } = await wp<Post[]>(`/pages?slug=${encodeURIComponent(slug)}&_fields=id,slug,date,modified,title,excerpt,content`);
  return data[0] ?? null;
}

export async function getCategories() {
  "use cache";
  cacheLife("article");
  cacheTag("wp");
  const { data } = await wp<Term[]>(`/categories?per_page=100&orderby=count&order=desc&hide_empty=true&_fields=id,name,slug,count`);
  return data;
}

export async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheLife("article");
  cacheTag("wp");
  const { data } = await wp<Term[]>(`/categories?slug=${encodeURIComponent(slug)}&_fields=id,name,slug,count`);
  return data[0] ?? null;
}

export function strip(html: string, max = 160) {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
  const t = html.replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => named[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

// Cover image straight from WordPress (not through /_next/image: fetching the original from
// WordPress takes ~4 s and the optimiser timed out, leaving broken images on a cold cache).
// srcSet uses the resized copies WordPress already made in the same shape as the original
// (e.g. 300/330/420/615 wide for the usual 615x410 covers); square crops are skipped.
// LiteSpeed serves these as WebP to browsers that accept it.
export type Cover = { src: string; srcSet: string; alt: string; w: number; h: number };
export function featured(p: Post): Cover | null {
  const m = p._embedded?.["wp:featuredmedia"]?.[0];
  if (!m?.source_url) return null;
  const w = m.media_details?.width || 1200;
  const h = m.media_details?.height || 800;
  const ratio = w / h;
  const byWidth = new Map<number, string>();
  for (const [name, s] of Object.entries(m.media_details?.sizes ?? {})) {
    if (name === "full" || !s?.source_url || !s.width || !s.height) continue;
    if (Math.abs(s.width / s.height - ratio) > ratio * 0.03) continue; // other shape (square crops etc.)
    if (s.width < w) byWidth.set(s.width, s.source_url);
  }
  byWidth.set(w, m.source_url);
  const srcSet = [...byWidth.entries()].sort((a, b) => a[0] - b[0]).map(([width, url]) => `${url} ${width}w`).join(", ");
  return { src: m.source_url, srcSet, alt: m.alt_text || "", w, h };
}

export async function getLatestByCategorySlug(slug: string, perPage = 5) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const cat = await getCategoryBySlug(slug);
  if (!cat) return [];
  const { data } = await wp<Post[]>(`/posts?per_page=${perPage}&categories=${cat.id}&_embed=1&_fields=${FIELDS}`);
  return data;
}

export function readingTime(html: string) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

// Fixed date (not "5h ago"): keeps pages fully cacheable.
export function timeAgo(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function primaryCategory(p: Post) {
  return p._embedded?.["wp:term"]?.[0]?.[0];
}

// White-paper posts carry a MetForm lead form that only works with WordPress's own scripts,
// so they are served by WordPress (pass-through), not by the coded frontend.
export function isWhitePaper(p: Post) {
  return (p._embedded?.["wp:term"]?.[0] ?? []).some((t) => t.slug === "white-paper");
}
export function postHref(p: Post) {
  // Relative on purpose: the routing layer (proxy.ts) sends white papers to WordPress, so the link stays on whichever host the visitor is on.
  return `/${p.slug}/`;
}

// White-paper titles end with " – Sponsor" (en dash). Split it off for the kicker; null when absent.
export function splitSponsor(title: string) {
  const t = strip(title, 400);
  const m = t.match(/^(.*\S)\s+[–-]\s+([^–-]{2,40})$/);
  return m ? { title: m[1], sponsor: m[2].trim() } : { title: t, sponsor: null as string | null };
}

// Adds ids to <h2>/<h3> in post HTML and returns them as a table of contents.
// WordPress posts here mostly use <h3> for sections; the FAQ and Sources headings are included.
export function withToc(html: string) {
  const items: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const out = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/g, (all, tag, attrs, inner) => {
    const text = strip(inner, 120);
    if (!text) return all;
    let id = (attrs.match(/id="([^"]+)"/) || [])[1] || text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
    while (used.has(id)) id += "-2";
    used.add(id);
    items.push({ id, text });
    return /id="/.test(attrs) ? all : `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
  });
  return { html: out, items };
}

// A summary that ends on a full sentence: the first sentence(s) that fit in max characters.
export function summary(html: string, max = 200) {
  const t = strip(html, 2000).replace(/\s*\[(…|&hellip;)\]\s*$/, "").replace(/\s*…$/, "");
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (end > 60) return cut.slice(0, end + 1);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
}

// Public address of the site (canonicals, structured data). Override with SITE_URL on staging.
export const SITE = (process.env.SITE_URL ?? "https://thetechmarketer.com").replace(/\/$/, "");

// The WordPress account "thetechmarketer" is the house account, not a person. Named authors show; it does not.
export function authorName(p: Post) {
  const a = p._embedded?.author?.[0];
  if (!a?.name || a.slug === "thetechmarketer" || a.name === "thetechmarketer") return null;
  return a.name;
}

// "Nov 18, 2026, 10:39 PM IST". WordPress `date` is already site-local time (GMT+5:30, no timezone name set).
export function stamp(local: string) {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return local;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const h = Number(m[4]);
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}, ${h % 12 || 12}:${m[5]} ${h < 12 ? "AM" : "PM"} IST`;
}

// Shown only when the post was edited more than an hour after it went out.
export function wasUpdated(p: Post) {
  if (!p.date_gmt || !p.modified_gmt) return false;
  return Date.parse(p.modified_gmt + "Z") - Date.parse(p.date_gmt + "Z") > 3_600_000;
}

export function photoCaption(p: Post) {
  return strip(p._embedded?.["wp:featuredmedia"]?.[0]?.caption?.rendered ?? "", 300);
}

export function postTags(p: Post): Term[] {
  return p._embedded?.["wp:term"]?.[1] ?? [];
}

// Editor's Picks: posts marked "Stick to the top of the blog" in WordPress, else posts tagged "editors-pick".
// Empty until an editor marks some; the homepage hides the block then.
export async function getEditorsPicks(n = 4) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const { data: sticky } = await wp<Post[]>(`/posts?sticky=true&per_page=${n}&_embed=1&_fields=${FIELDS}`);
  if (sticky.length) return sticky;
  const { data: tag } = await wp<{ id: number }[]>(`/tags?slug=editors-pick&_fields=id`);
  if (!tag[0]) return [];
  const { data } = await wp<Post[]>(`/posts?tags=${tag[0].id}&per_page=${n}&_embed=1&_fields=${FIELDS}`);
  return data;
}
