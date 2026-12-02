// Audit of all white papers via the WordPress REST API (GET only, 3 concurrent, 200 ms delay). Prints JSON to stdout.
// Usage: WP_URL=https://... node scripts/audit-whitepapers.mjs > audit.json
const WP = process.env.WP_URL ?? "https://linear-aliceblue-oryx-14.hostingersite.com";
const API = `${WP}/wp-json/wp/v2`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function get(url) {
  const wait = Math.max(0, last + 200 - Date.now());
  last = Date.now() + wait;
  await sleep(wait);
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return { json: await r.json(), pages: Number(r.headers.get("x-wp-totalpages") ?? 1) };
    } catch (e) {
      if (attempt >= 5) throw e;
      console.error(`retry ${attempt}: ${e.message}`);
      await sleep(3000 * attempt);
    }
  }
}
const cat = (await get(`${API}/categories?slug=white-paper&_fields=id`)).json[0]?.id;
if (!cat) throw new Error("white-paper category not found");
const q = (n) => `${API}/posts?categories=${cat}&per_page=20&page=${n}&_fields=id,slug,title,date,content,categories`;
const first = await get(q(1));
let posts = first.json;
const rest = Array.from({ length: first.pages - 1 }, (_, i) => i + 2);
const workers = Array.from({ length: 3 }, async () => {
  while (rest.length) { const n = rest.shift(); const got = (await get(q(n))).json; posts = posts.concat(got); }
});
await Promise.all(workers);
const decode = (t) => t.replace(/&#8211;|&ndash;/g, "–").replace(/&#8217;/g, "’").replace(/&amp;/g, "&").replace(/&#038;/g, "&");
const seen = new Map();
const rows = posts.map((p) => {
  const html = p.content?.rendered ?? "";
  const title = decode(p.title?.rendered ?? "");
  const stripped = html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<form[\s\S]*?<\/form>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&[#\w]+;/g, " ").replace(/\s+/g, " ").trim();
  const formWrap = /metform-form-content/.test(html);
  const m = html.match(/data-form-id=["'](\d+)["']/) ?? html.match(/metform-form-id-(\d+)/) ?? html.match(/mf-response-props-id-(\d+)/);
  seen.set(p.slug, (seen.get(p.slug) ?? 0) + 1);
  return {
    id: p.id, slug: p.slug, title, date: p.date,
    textLength: stripped.length, hasText: stripped.length > 0,
    images: (html.match(/<img\b/gi) ?? []).length,
    hasForm: formWrap, formId: formWrap ? (m ? m[1] : null) : null,
    sponsorTitle: / [–-] Sponsor\s*$/i.test(title), // literal " – Sponsor"
    sponsorSuffix: (title.match(/ [–-] ([^–-]{2,40})$/) ?? [])[1] ?? null, // " – <Company>" suffix
    headings: (html.match(/<h[1-6]\b/gi) ?? []).length, lists: (html.match(/<(ul|ol)\b/gi) ?? []).length, tables: (html.match(/<table\b/gi) ?? []).length,
    embeds: (html.match(/<(iframe|video|svg|canvas|object|embed)\b/gi) ?? []).length,
    elementor: /data-elementor-type|elementor-element|elementor-widget/.test(html),
    badSlug: { nonAscii: /[^\x00-\x7f]/.test(p.slug) || /%[0-9a-f]{2}/i.test(p.slug), dot: p.slug.includes("."), upper: /[A-Z]/.test(p.slug) },
    htmlBytes: Buffer.byteLength(html), over300KB: Buffer.byteLength(html) > 300 * 1024,
  };
});
for (const r of rows) r.duplicateSlug = seen.get(r.slug) > 1;
console.log(JSON.stringify({ wp: WP, total: rows.length, rows }, null, 1));
