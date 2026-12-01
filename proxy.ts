// HANDOFF (2026-11-19): Routing layer. Runs BEFORE rendering, so it can return real HTTP 308s and 404s
// (a page that has started streaming under Cache Components cannot change its status any more).
//
// Rule: the coded frontend serves news posts, the homepage, categories and feeds. Everything else
// belongs to WordPress and is passed through:
//   - WordPress pages (landing pages, thank-you pages, About, Contact, Memes, Quiz...) -> WordPress
//   - white-paper posts (MetForm lead forms need WordPress scripts)                 -> WordPress
//   - any other WordPress URL shape we do not build (/tag/, /author/, /page/2/, ...) -> WordPress
//   - a single-segment slug that is neither a post nor a page                       -> real 404
//
// WP_PASSTHROUGH=redirect (default, prototype): 308 to the live site.
// WP_PASSTHROUGH=rewrite (production): serve WordPress from WP_ORIGIN_URL under the same domain, so URLs never change.
// LEFT: in production WP_ORIGIN_URL must be a separate origin for WordPress (e.g. a wp. subdomain), or rewrite loops.
import { NextResponse, type NextRequest } from "next/server";
import { landings } from "@/lib/landings";

const WP = process.env.WP_URL ?? "https://thetechmarketer.com";
const ORIGIN = process.env.WP_ORIGIN_URL ?? WP;
// Single-segment routes the coded frontend owns. Add a name here when you add app/<name>/page.tsx.
const OWN_ROUTES = new Set(["search"]);
const MODE = process.env.WP_PASSTHROUGH === "rewrite" ? "rewrite" : "redirect";
const API = `${WP}/wp-json/wp/v2`;

type Kind = "post" | "white-paper" | "page" | "missing";
// Best-effort memory cache (5 min). Proxy may run in a fresh instance, so this is only an optimisation.
const memo = new Map<string, { kind: Kind; at: number }>();
let whitePaperId: number | null = null;

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

async function classify(slug: string): Promise<Kind | null> {
  const hit = memo.get(slug);
  if (hit && Date.now() - hit.at < 300_000) return hit.kind;
  if (whitePaperId === null) {
    const c = await json<{ id: number }[]>(`${API}/categories?slug=white-paper&_fields=id`);
    whitePaperId = c?.[0]?.id ?? -1;
  }
  const s = encodeURIComponent(slug);
  const posts = await json<{ categories: number[] }[]>(`${API}/posts?slug=${s}&_fields=id,categories`);
  if (posts === null) return null; // WordPress unreachable: let the page handle it
  let kind: Kind;
  if (posts.length) kind = posts[0].categories.includes(whitePaperId) ? "white-paper" : "post";
  else {
    const pages = await json<unknown[]>(`${API}/pages?slug=${s}&_fields=id`);
    if (pages === null) return null;
    kind = pages.length ? "page" : "missing";
  }
  memo.set(slug, { kind, at: Date.now() });
  return kind;
}

function toWordPress(req: NextRequest) {
  const target = new URL(req.nextUrl.pathname + req.nextUrl.search, MODE === "rewrite" ? ORIGIN : WP);
  return MODE === "rewrite" ? NextResponse.rewrite(target) : NextResponse.redirect(target, 308);
}

export async function proxy(req: NextRequest) {
  const parts = req.nextUrl.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return NextResponse.next();
  // Multi-segment URLs the app does not build (tags, authors, archives...) belong to WordPress.
  if (parts.length > 1) return toWordPress(req);

  const slug = decodeURIComponent(parts[0]);
  if (OWN_ROUTES.has(slug)) return NextResponse.next(); // routes this app builds itself (see app/)
  if (landings[slug]) return NextResponse.next(); // demo landing page built in this app
  const kind = await classify(slug);
  if (kind === "post" || kind === null) return NextResponse.next();
  if (kind === "missing") return NextResponse.rewrite(new URL("/_not-found", req.url), { status: 404 });
  return toWordPress(req); // page or white paper
}

export const config = {
  // Skip routes this app owns and static files (anything with a dot).
  matcher: ["/((?!api/|_next/|category/|feed/|feed$|category$|.*\\.).+)"],
};
