// HANDOFF (2026-11-19): Routing layer. Runs BEFORE rendering, so it can return real HTTP 308s and 404s
// (a page that has started streaming under Cache Components cannot change its status any more).
//
// Rule: the coded frontend serves news posts, the homepage, categories and feeds. Everything else
// belongs to WordPress and is passed through:
//   - WordPress pages (landing pages, thank-you pages, About, Contact, Memes, Quiz...) -> WordPress
//   - white-paper posts (MetForm lead forms need WordPress scripts)                 -> WordPress
//   - any other WordPress URL shape we do not build (/tag/, /author/, /page/2/, ...) -> WordPress
//   - a single-segment slug that is neither a post nor a page: ask the origin (HEAD). Coded landing folders and server
//     files exist there -> passed through; only if the origin also says 404 -> our real 404
// POST requests (OTP lead handler at /store-data/lp-otp-handler.php) pass through too: a 308 keeps method and body,
// but rewrite mode (WP_PASSTHROUGH=rewrite) is the safe production mode for them (the URL never changes).
//
// WP_PASSTHROUGH=redirect (default, prototype): 308 to the live site.
// WP_PASSTHROUGH=rewrite (production): serve WordPress from WP_ORIGIN_URL under the same domain, so URLs never change.
// LEFT: in production WP_ORIGIN_URL must be a separate origin for WordPress (e.g. a wp. subdomain), or rewrite loops.
import { parseForm } from "@/lib/whitepaperForm";
import { NextResponse, type NextRequest } from "next/server";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { landings } from "@/lib/landings";

const WP = process.env.WP_URL ?? "https://thetechmarketer.com";
const ORIGIN = process.env.WP_ORIGIN_URL ?? WP;
// Single-segment routes the coded frontend owns. Add a name here when you add app/<name>/page.tsx.
const OWN_ROUTES = new Set(["search"]);
const MODE = process.env.WP_PASSTHROUGH === "rewrite" ? "rewrite" : "redirect";
const API = `${WP}/wp-json/wp/v2`;
// WHITEPAPERS_IN_APP=1: white papers (category white-paper) are served by this app instead of WordPress. Default OFF.
// ?wp=1 always sends a post/page to WordPress (the "original page" link); WHITEPAPERS_WP_ONLY (comma separated slugs)
// keeps single papers the new page cannot render on WordPress. Both only apply while the flag is on.
const WP_IN_APP = process.env.WHITEPAPERS_IN_APP === "1";
const WP_ONLY = new Set((process.env.WHITEPAPERS_WP_ONLY ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));

// CODED_PAGES: comma separated WordPress page slugs drawn by this app in the new design (components/InfoPage.tsx). Default none.
const CODED_PAGES = new Set((process.env.CODED_PAGES ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));

type Kind = "post" | "white-paper" | "page" | "front" | "missing";
// Best-effort memory cache (5 min). Proxy may run in a fresh instance, so this is only an optimisation.
// Kept on globalThis so /api/revalidate (same server process) can forget a slug when WordPress publishes or edits it.
// Known kinds are remembered 1 hour, "missing" only 5 minutes (a new post may appear at that address).
const g = globalThis as unknown as { __ttmKind?: Map<string, { kind: Kind; at: number }> };
const memo = (g.__ttmKind ??= new Map());
let whitePaperId: number | null = null;

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

async function getWhitePaperId() {
  if (whitePaperId === null) {
    const c = await json<{ id: number }[]>(`${API}/categories?slug=white-paper&_fields=id`);
    whitePaperId = c?.[0]?.id ?? -1;
  }
  return whitePaperId;
}

// Owner 2026-12-08: white papers without a MetForm form the new page can draw (157 of 346 on 2026-12-05: old Formidable
// or link-only papers, plus one MetForm the parser does not read) stay on their original WordPress page, as they were.
// When the REST content carries the form template, parseForm decides. Some WordPress installs (seen on the test copy)
// return the MetForm shortcode box empty; the marker alone then still counts as a MetForm paper.
function hasCodedForm(html: string) {
  if (html.includes("mf-template")) return parseForm(html) !== null;
  return /mf-form-shortcode|mf-form-wrapper|elementor-widget-metform/.test(html);
}

async function classify(slug: string): Promise<Kind | null> {
  const hit = memo.get(slug);
  if (hit && Date.now() - hit.at < (hit.kind === "missing" ? 300_000 : 3_600_000)) return hit.kind;
  const wpId = await getWhitePaperId();
  const s = encodeURIComponent(slug);
  // `content` is requested only to spot posts built with Elementor (15 of 2,316 on 2026-12-01): their markup needs
  // Elementor's own CSS and scripts, so, like pages and white papers, WordPress has to serve them.
  const posts = await json<{ categories: number[]; content?: { rendered?: string } }[]>(`${API}/posts?slug=${s}&_fields=id,categories,content`);
  if (posts === null) return null; // WordPress unreachable: let the page handle it
  let kind: Kind;
  if (posts.length) {
    const html = posts[0].content?.rendered ?? "";
    kind = posts[0].categories.includes(wpId) ? (hasCodedForm(html) ? "white-paper" : "page") : /data-elementor-type|elementor-element|elementor-widget/.test(html) ? "page" : "post";
  }
  else {
    const pages = await json<{ link?: string }[]>(`${API}/pages?slug=${s}&_fields=id,link`);
    if (pages === null) return null;
    // The page WordPress uses as its static front page (e.g. /business-home-5/): WordPress answers its slug with a 301
    // to its own home, which in rewrite mode would send visitors to the WordPress host. Send them to our homepage.
    const front = (() => { try { return new URL(pages[0]?.link ?? "x:").pathname === "/"; } catch { return false; } })();
    kind = pages.length ? (front ? "front" : "page") : "missing";
  }
  memo.set(slug, { kind, at: Date.now() });
  return kind;
}

function wpTarget(pathAndQuery: string) {
  return new URL(pathAndQuery, MODE === "rewrite" ? ORIGIN : WP);
}

function toWordPress(req: NextRequest) {
  const target = wpTarget(req.nextUrl.pathname + req.nextUrl.search);
  return MODE === "rewrite" ? NextResponse.rewrite(target) : NextResponse.redirect(target, 308);
}

// Coded landing pages (public_html/<slug>/index.html) and other server files are not in the REST API. Before a 404,
// ask the origin with a HEAD request (5 s timeout, answer cached 5 min). Anything but 404 belongs to the origin.
const originMemo = new Map<string, { exists: boolean; at: number }>();
async function originHas(pathname: string): Promise<boolean> {
  const hit = originMemo.get(pathname);
  if (hit && Date.now() - hit.at < 300_000) return hit.exists;
  let exists = true; // unreachable or timeout: do not risk a false 404 on a live campaign page
  try {
    const r = await fetch(new URL(pathname, ORIGIN), { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(5000) });
    exists = r.status !== 404;
  } catch {
    return true;
  }
  originMemo.set(pathname, { exists, at: Date.now() });
  return exists;
}

function notFound(req: NextRequest) {
  return NextResponse.rewrite(new URL("/_not-found", req.url), { status: 404 });
}

// Files this app serves itself: anything in public/ (and the /icon.png metadata route).
function isOwnFile(pathname: string) {
  if (pathname === "/icon.png" || pathname === "/news-sitemap.xml") return true; // /news-sitemap.xml: app/news-sitemap.xml/route.ts
  if (pathname.includes("..") || pathname.includes("\\")) return false;
  try {
    return existsSync(join(process.cwd(), "public", decodeURIComponent(pathname)));
  } catch {
    return false;
  }
}

// Short links: /?p=<id> and /?page_id=<id> (WordPress "shortlink"). 308 to the canonical address.
async function shortLink(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const postId = q.get("p");
  const pageId = q.get("page_id");
  const id = postId ?? pageId;
  if (!id || !/^\d{1,10}$/.test(id)) return null;
  const rest = new URLSearchParams(q);
  rest.delete("p");
  rest.delete("page_id");
  const tail = rest.size ? `?${rest}` : "";
  if (postId) {
    const post = await json<{ slug: string; categories: number[] }>(`${API}/posts/${id}?_fields=slug,categories`);
    if (post) {
      const path = `/${post.slug}/${tail}`;
      if (post.categories.includes(await getWhitePaperId())) return MODE === "rewrite" ? NextResponse.rewrite(wpTarget(path)) : NextResponse.redirect(wpTarget(path), 308);
      return NextResponse.redirect(new URL(path, req.nextUrl), 308);
    }
  } else {
    const page = await json<{ link: string }>(`${API}/pages/${id}?_fields=link`);
    if (page) {
      const u = new URL(page.link);
      return MODE === "rewrite" ? NextResponse.rewrite(wpTarget(u.pathname + tail)) : NextResponse.redirect(wpTarget(u.pathname + tail), 308);
    }
  }
  // Unknown id. If WordPress is unreachable let the homepage render instead of a false 404.
  const probe = await json<unknown>(`${API}/types/post`);
  return probe === null ? null : notFound(req);
}

export async function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    if (req.nextUrl.searchParams.has("p") || req.nextUrl.searchParams.has("page_id")) {
      const r = await shortLink(req);
      if (r) return r;
    }
    return NextResponse.next();
  }

  // Dotted paths (robots.txt, sitemap_index.xml, ads.txt, llms.txt, wp-login.php, wp-content/...): only the files
  // this app serves stay here, the rest belongs to WordPress.
  if (parts[parts.length - 1].includes(".") || parts.some((p) => p.startsWith("."))) {
    return isOwnFile(pathname) ? NextResponse.next() : toWordPress(req);
  }

  // Routes this app builds: /feed/, /category/<slug>/, /category/<slug>/page/<n>/, /category/<slug>/feed/.
  // Nested categories (/category/<parent>/<child>/...) and everything else under /category/ belong to WordPress.
  if (parts[0] === "category") {
    const own =
      parts.length === 2 ||
      (parts.length === 3 && parts[2] === "feed") ||
      (parts.length === 4 && parts[2] === "page" && /^\d+$/.test(parts[3]));
    return own ? NextResponse.next() : toWordPress(req);
  }
  if (parts[0] === "feed") return parts.length === 1 ? NextResponse.next() : toWordPress(req);

  // Multi-segment URLs the app does not build (tags, authors, archives...) belong to WordPress.
  if (parts.length > 1) return toWordPress(req);

  const slug = decodeURIComponent(parts[0]);
  if (OWN_ROUTES.has(slug)) return NextResponse.next(); // routes this app builds itself (see app/)
  if (landings[slug]) return NextResponse.next(); // demo landing page built in this app
  if (WP_IN_APP && req.nextUrl.searchParams.get("wp") === "1") return toWordPress(req); // escape hatch: original WordPress page
  const kind = await classify(slug);
  if (kind === "page" && CODED_PAGES.has(slug.toLowerCase()) && req.nextUrl.searchParams.get("wp") !== "1") return NextResponse.next();
  if (WP_IN_APP && kind === "white-paper" && !WP_ONLY.has(slug.toLowerCase())) return NextResponse.next();
  if (kind === "post" || kind === null) return NextResponse.next();
  if (kind === "front") return NextResponse.redirect(new URL("/", req.nextUrl), 301);
  if (kind === "missing") return (await originHas(pathname)) ? toWordPress(req) : notFound(req);
  return toWordPress(req); // page or white paper
}

export const config = {
  // Everything except Next internals and this app's own API. Dotted paths, /category/ and /feed/ are decided in proxy().
  matcher: ["/((?!api/|_next/).*)"],
};
