#!/usr/bin/env node
// URL audit for the go-live. READ-ONLY: only GET requests, to the public WordPress REST API, to the NEW site (BASE)
// and to a small sample of the LIVE site (max 3 concurrent, 150 ms delay). Re-runnable, no dependencies.
//
//   BASE=http://localhost:3115 node scripts/audit-urls.mjs
//   env: BASE (default http://localhost:3115), LIVE (default https://thetechmarketer.com), SAMPLE (default 150),
//        NEW_CONCURRENCY (default 4, requests to your own server), OUT (report path), LIMIT (cap URLs per class, for a dry run)
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.env.BASE ?? "http://localhost:3115").replace(/\/$/, "");
const LIVE = (process.env.LIVE ?? "https://thetechmarketer.com").replace(/\/$/, "");
const SAMPLE = Number(process.env.SAMPLE ?? 150);
const NEWC = Number(process.env.NEW_CONCURRENCY ?? 4);
const LIMIT = process.env.LIMIT ? Number(process.env.LIMIT) : Infinity;
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.OUT ?? resolve(here, "../../research/url-audit-2026-12-01.md");
const UA = "TTM-URL-audit/1.0 (read-only)";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pool(items, conc, delay, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(conc, items.length) }, async () => {
      while (i < items.length) {
        const n = i++;
        out[n] = await fn(items[n], n);
        if (delay) await sleep(delay);
      }
    }),
  );
  return out;
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const norm = (s) => decode(s ?? "").replace(/\s+/g, " ").trim();
const pathOf = (u) => {
  try {
    return new URL(u, "http://x").pathname.replace(/%[0-9a-f]{2}/gi, (m) => m.toUpperCase());
  } catch {
    return u;
  }
};

// ---------- Step 1: list every public address via the REST API ----------
async function listAll(type, fields) {
  const items = [];
  let page = 1, pages = 1;
  do {
    const r = await fetch(`${LIVE}/wp-json/wp/v2/${type}?per_page=100&page=${page}&_fields=${fields}`, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(`${type} page ${page}: HTTP ${r.status}`);
    pages = Number(r.headers.get("x-wp-totalpages") ?? 1);
    items.push(...(await r.json()));
    page++;
    await sleep(150);
  } while (page <= pages);
  return items;
}

console.log("Step 1: listing from the REST API");
const categories = await listAll("categories", "id,slug,link,parent,count");
const wpCat = categories.find((c) => c.slug === "white-paper");
const posts = await listAll("posts", "id,slug,link,categories,date");
const pages = await listAll("pages", "id,slug,link,parent");
const tags = await listAll("tags", "id,slug,link,count");
const cap = (a) => a.slice(0, LIMIT);

const entries = [];
for (const p of cap(posts)) {
  const wpPaper = wpCat && p.categories.includes(wpCat.id);
  entries.push({ cls: wpPaper ? "white-paper" : "post", url: pathOf(p.link), expect: wpPaper ? 308 : 200, expectLoc: wpPaper ? `${LIVE}${pathOf(p.link)}` : null, compare: !wpPaper });
}
for (const p of cap(pages)) if (pathOf(p.link) !== "/") entries.push({ cls: "page", url: pathOf(p.link), expect: 308, expectLoc: `${LIVE}${pathOf(p.link)}`, compare: false });
for (const c of cap(categories)) {
  const nested = c.parent !== 0;
  entries.push({
    cls: nested ? "category-nested" : "category",
    url: pathOf(c.link),
    expect: nested ? 308 : 200,
    expectLoc: nested ? `${LIVE}${pathOf(c.link)}` : null,
    compare: !nested,
    // a nested category is also reachable as /category/<slug>/ on the live site
    alsoFlat: nested ? `/category/${c.slug}/` : null,
  });
}
for (const t of cap(tags)) entries.push({ cls: "tag", url: pathOf(t.link), expect: 308, expectLoc: `${LIVE}${pathOf(t.link)}`, compare: false });
for (const s of ["this-slug-does-not-exist-audit-1", "zz-no-such-article-audit-2", "no-such-page-audit-3"]) entries.push({ cls: "missing", url: `/${s}/`, expect: 404, expectLoc: null, compare: false });

// Plumbing: routes that must reach WordPress or this app (see proxy.ts)
const sample0 = posts.find((p) => !(wpCat && p.categories.includes(wpCat.id)));
for (const [u, exp, loc] of [
  ["/robots.txt", 308, `${LIVE}/robots.txt`],
  ["/sitemap_index.xml", 308, `${LIVE}/sitemap_index.xml`],
  ["/ads.txt", 308, `${LIVE}/ads.txt`],
  ["/llms.txt", 308, `${LIVE}/llms.txt`],
  ["/wp-login.php", 308, `${LIVE}/wp-login.php`],
  // Coded landing folders on the origin (not in the REST API): must pass through, never 404
  ...["/the-strategy-behind-smarter-wms/", "/organized-chaos-ai-orchestration-for-inbound-logistics/", "/is-your-microscope-measurement-precise/", "/what-your-3pl-really-costs-5-invoice-checks-for-2027/", "/thank-you-organized-chaos-ai-orchestration-for-inbound-logistics/", "/top-20-erp-comparison/", "/smarter-wms-webinar/", "/store-data/lp-otp-handler.php"].map((u) => [u, 308, `${LIVE}${u}`]),
  ["/news-sitemap.xml", 200, null],
  ["/feed/", 200, null],
  ["/search/", 200, null],
  ["/icon.png", 200, null],
  ["/", 200, null],
  ...(sample0 ? [[`/?p=${sample0.id}`, 308, `${BASE}${pathOf(sample0.link)}`]] : []),
  ["/?p=999999999", 404, null],
]) entries.push({ cls: "plumbing", url: u, expect: exp, expectLoc: loc, compare: false });

const counts = {};
for (const e of entries) counts[e.cls] = (counts[e.cls] ?? 0) + 1;
console.log("Counts:", counts, "total", entries.length);

// ---------- Step 2: request every address on the NEW site ----------
console.log(`Step 2: requesting ${entries.length} URLs on ${BASE}`);
const metaRe = {
  title: /<title[^>]*>([\s\S]*?)<\/title>/i,
  canonical: /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']|<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i,
};
function meta(html) {
  const t = html.match(metaRe.title);
  const c = html.match(metaRe.canonical);
  return { title: t ? norm(t[1]) : null, canonical: c ? decode(c[1] ?? c[2]) : null };
}
async function hit(base, url, wantBody) {
  const t0 = performance.now();
  try {
    const r = await fetch(base + url, { redirect: "manual", headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(90000) });
    const body = r.status === 200 || r.status === 404 ? await r.text() : (await r.arrayBuffer(), "");
    const ms = Math.round(performance.now() - t0);
    return { status: r.status, location: r.headers.get("location"), ms, ...(wantBody ? meta(body) : {}) };
  } catch (e) {
    return { status: 0, location: null, ms: Math.round(performance.now() - t0), error: String(e.cause?.code ?? e.message) };
  }
}
let done = 0;
const results = await pool(entries, NEWC, 0, async (e) => {
  const r = await hit(BASE, e.url, true);
  if (++done % 200 === 0) console.log(`  ${done}/${entries.length}`);
  return { ...e, got: r };
});

const mismatches = [];
function sameLoc(got, want) {
  if (!got) return false;
  try {
    return new URL(got, BASE).href === new URL(want, BASE).href;
  } catch {
    return got === want;
  }
}
for (const r of results) {
  const g = r.got;
  if (g.status !== r.expect) mismatches.push({ kind: "status", cls: r.cls, url: r.url, expected: String(r.expect), got: `${g.status}${g.location ? " -> " + g.location : ""}${g.error ? " (" + g.error + ")" : ""}` });
  else if (r.expectLoc && !sameLoc(g.location, r.expectLoc)) mismatches.push({ kind: "location", cls: r.cls, url: r.url, expected: r.expectLoc, got: g.location ?? "(none)" });
}
// nested categories also answer on the flat URL on the live site
const flat = entries.filter((e) => e.alsoFlat);
const flatRes = await pool(flat, NEWC, 0, async (e) => ({ e, g: await hit(BASE, e.alsoFlat, false) }));
for (const { e, g } of flatRes) if (g.status !== 200) mismatches.push({ kind: "status", cls: "category-flat-of-nested", url: e.alsoFlat, expected: "200", got: String(g.status) });

// ---------- Step 3: compare a sample against the LIVE site ----------
const okPosts = results.filter((r) => r.cls === "post" && r.got.status === 200);
const shuffled = [...okPosts].sort(() => Math.random() - 0.5).slice(0, SAMPLE);
const toCompare = [...shuffled, ...results.filter((r) => r.cls === "category" && r.got.status === 200)];
console.log(`Step 3: comparing ${toCompare.length} URLs with the live site (3 concurrent, 150 ms delay)`);
const cmp = await pool(toCompare, 3, 150, async (r) => ({ r, live: await hit(LIVE, r.url, true) }));
const titleMis = [], canonMis = [], liveErr = [];
for (const { r, live } of cmp) {
  if (live.status !== 200) {
    liveErr.push({ url: r.url, status: live.status, loc: live.location });
    continue;
  }
  const nt = r.got.title, lt = live.title;
  if (nt !== lt) titleMis.push({ cls: r.cls, url: r.url, expected: lt, got: nt });
  const np = r.got.canonical ? pathOf(r.got.canonical) : null, lp = live.canonical ? pathOf(live.canonical) : null;
  if (np !== lp) canonMis.push({ cls: r.cls, url: r.url, expected: live.canonical, got: r.got.canonical });
}

// ---------- Report ----------
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const slowest = [...results].sort((a, b) => b.got.ms - a.got.ms).slice(0, 20);
const byClass = {};
for (const r of results) {
  const c = (byClass[r.cls] ??= { total: 0, ok: 0, statuses: {} });
  c.total++;
  c.statuses[r.got.status] = (c.statuses[r.got.status] ?? 0) + 1;
  if (!mismatches.some((m) => m.url === r.url && m.cls === r.cls)) c.ok++;
}
const nPostBad = mismatches.filter((m) => m.cls === "post").length;
const pass = (b) => (b ? "PASS" : "FAIL");
const has = (cls) => mismatches.filter((m) => m.cls === cls).length;
const maxMs = Math.max(...results.map((r) => r.got.ms));
const plumbBad = mismatches.filter((m) => m.cls === "plumbing");
const L = [];
L.push(`# URL audit ${new Date().toISOString().slice(0, 10)}`, "");
L.push(`Generated ${new Date().toISOString()} by \`scripts/audit-urls.mjs\`. New site: \`${BASE}\`. Live site: \`${LIVE}\`. READ-ONLY (GET only).`, "");
L.push("## Launch-blocking checks", "", "| Result | Check |", "|---|---|");
L.push(`| ${pass(nPostBad === 0)} | Every public post returns 200 on the new site (${(byClass.post?.ok ?? 0)}/${byClass.post?.total ?? 0}) |`);
L.push(`| ${pass(has("white-paper") === 0)} | Every white paper redirects 308 to the live site (${byClass["white-paper"]?.ok ?? 0}/${byClass["white-paper"]?.total ?? 0}) |`);
L.push(`| ${pass(has("page") === 0)} | Every WordPress page redirects 308 to the live site (${byClass.page?.ok ?? 0}/${byClass.page?.total ?? 0}) |`);
L.push(`| ${pass(has("category") === 0)} | Every top-level category returns 200 (${byClass.category?.ok ?? 0}/${byClass.category?.total ?? 0}) |`);
L.push(`| ${pass(has("category-nested") + has("category-flat-of-nested") === 0)} | Nested categories redirect 308 to WordPress; their flat URL returns 200 (${byClass["category-nested"]?.ok ?? 0}/${byClass["category-nested"]?.total ?? 0}) |`);
L.push(`| ${pass(has("tag") === 0)} | Every tag redirects 308 to the live site (${byClass.tag?.ok ?? 0}/${byClass.tag?.total ?? 0}) |`);
L.push(`| ${pass(has("missing") === 0)} | Unknown slugs return a real 404 |`);
L.push(`| ${pass(plumbBad.length === 0)} | robots.txt, sitemap_index.xml, ads.txt, llms.txt, wp-login.php, /?p=, news sitemap, feed, search, icon (${plumbBad.length} problems) |`);
L.push(`| ${pass(canonMis.length === 0)} | Canonical path equals live on sample (${canonMis.length} mismatches of ${cmp.length}) |`);
L.push(`| ${pass(titleMis.length === 0)} | Title equals live on sample (${titleMis.length} mismatches of ${cmp.length}); fixed by wiring lib/rankmath.ts into generateMetadata |`);
L.push(`| ${pass(maxMs < 10000)} | No response slower than 10 s (slowest ${maxMs} ms, first render of a post is slow, rerun warm for real numbers) |`, "");
L.push("## Counts per class", "", "| Class | Requested | As expected | Status codes seen |", "|---|---|---|---|");
for (const [k, v] of Object.entries(byClass)) L.push(`| ${k} | ${v.total} | ${v.ok} | ${Object.entries(v.statuses).map(([s, n]) => `${s} x${n}`).join(", ")} |`);
L.push("", `Live comparison: ${shuffled.length} random posts plus ${toCompare.length - shuffled.length} categories; ${liveErr.length} could not be fetched live.`, "");
const section = (h, rows, cols) => {
  L.push(`## ${h} (${rows.length})`, "");
  if (!rows.length) return L.push("None.", "");
  L.push(`| ${cols.map((c) => c[0]).join(" | ")} |`, `|${cols.map(() => "---").join("|")}|`);
  for (const r of rows.slice(0, 400)) L.push(`| ${cols.map((c) => esc(r[c[1]])).join(" | ")} |`);
  if (rows.length > 400) L.push(`| ... ${rows.length - 400} more not shown | | | | |`);
  L.push("");
};
section("Status and redirect mismatches", mismatches, [["Class", "cls"], ["URL", "url"], ["Expected", "expected"], ["Got", "got"]]);
section("Canonical path mismatches vs live", canonMis, [["Class", "cls"], ["URL", "url"], ["Expected (live)", "expected"], ["Got (new)", "got"]]);
section("Title mismatches vs live", titleMis, [["Class", "cls"], ["URL", "url"], ["Expected (live)", "expected"], ["Got (new)", "got"]]);
section("Live site could not be compared", liveErr, [["URL", "url"], ["Live status", "status"], ["Location", "loc"]]);
L.push("## 20 slowest responses (new site)", "", "| ms | Status | Class | URL |", "|---|---|---|---|");
for (const r of slowest) L.push(`| ${r.got.ms} | ${r.got.status} | ${r.cls} | ${esc(r.url)} |`);
L.push("");
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, L.join("\n"));
console.log("Report written to", OUT);
