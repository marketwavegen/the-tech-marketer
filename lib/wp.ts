// HANDOFF (2026-11-19): WordPress REST fetchers (cached with 'use cache'). DONE: posts, pages, categories, white-paper helpers (isWhitePaper, postHref).
// HANDOFF (2026-11-19): LEFT: authors (REST returns only 'thetechmarketer'), Most Read (needs analytics data), search, draft preview, Rank Math SEO head (getHead) so titles/canonicals/schema match the live site exactly.
// HANDOFF (2026-11-19): WP_URL env var can point this at a staging WordPress.
import { cacheLife } from "next/cache";

// WordPress stays the CMS. Change this to a staging WP URL if needed.
export const WP = process.env.WP_URL ?? "https://thetechmarketer.com";
const API = `${WP}/wp-json/wp/v2`;

export type Term = { id: number; name: string; slug: string; count: number };
export type Post = {
  id: number;
  slug: string;
  date: string;
  modified: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  categories: number[];
  _embedded?: {
    "wp:featuredmedia"?: { source_url: string; alt_text?: string; media_details?: { width: number; height: number } }[];
    "wp:term"?: Term[][];
    author?: { name: string }[];
  };
};

const FIELDS = "id,slug,date,modified,title,excerpt,content,categories,_embedded,_links";

async function wp<T>(path: string): Promise<{ data: T; total: number }> {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) return { data: [] as unknown as T, total: 0 };
  return { data: (await res.json()) as T, total: Number(res.headers.get("x-wp-total") ?? 0) };
}

export async function getLatestPosts(perPage = 12, category?: number) {
  "use cache";
  cacheLife("minutes");
  const cat = category ? `&categories=${category}` : "";
  const { data } = await wp<Post[]>(`/posts?per_page=${perPage}&_embed=1&_fields=${FIELDS}${cat}`);
  return data;
}

export async function getPostBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  const { data } = await wp<Post[]>(`/posts?slug=${encodeURIComponent(slug)}&_embed=1&_fields=${FIELDS}`);
  return data[0] ?? null;
}

export async function getPageBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  const { data } = await wp<Post[]>(`/pages?slug=${encodeURIComponent(slug)}&_fields=id,slug,date,modified,title,excerpt,content`);
  return data[0] ?? null;
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  const { data } = await wp<Term[]>(`/categories?per_page=100&orderby=count&order=desc&hide_empty=true&_fields=id,name,slug,count`);
  return data;
}

export async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  const { data } = await wp<Term[]>(`/categories?slug=${encodeURIComponent(slug)}&_fields=id,name,slug,count`);
  return data[0] ?? null;
}

export function strip(html: string, max = 160) {
  const t = html.replace(/<[^>]+>/g, "").replace(/&#8217;/g, "’").replace(/&#8211;/g, "–").replace(/&hellip;/g, "…").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

export function featured(p: Post) {
  const m = p._embedded?.["wp:featuredmedia"]?.[0];
  return m ? { src: m.source_url, alt: m.alt_text || "", w: m.media_details?.width ?? 1200, h: m.media_details?.height ?? 675 } : null;
}

export async function getLatestByCategorySlug(slug: string, perPage = 5) {
  "use cache";
  cacheLife("minutes");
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
  return isWhitePaper(p) ? `${WP}/${p.slug}/` : `/${p.slug}/`;
}
