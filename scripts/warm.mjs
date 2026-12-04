// Warm the cache after a deploy: visits the homepage, the top categories and the newest posts once, so real visitors
// never hit an empty cache. Usage: node scripts/warm.mjs https://<frontend-host> [number of posts, default 200]
const base = (process.argv[2] ?? "").replace(/\/$/, "");
const n = Number(process.argv[3] ?? 200);
const wp = process.env.WP_URL ?? "https://thetechmarketer.com";
if (!base) { console.error("usage: node scripts/warm.mjs https://host [posts]"); process.exit(1); }
const get = async (u) => { const t = Date.now(); try { const r = await fetch(u, { redirect: "manual" }); await r.arrayBuffer(); return `${r.status} ${Date.now() - t}ms ${u}`; } catch (e) { return `ERR ${u} ${e.message}`; } };
const urls = [`${base}/`, `${base}/category/white-paper/`];
const cats = await (await fetch(`${wp}/wp-json/wp/v2/categories?per_page=12&orderby=count&order=desc&_fields=slug`)).json();
urls.push(...cats.map((c) => `${base}/category/${c.slug}/`));
for (let page = 1; urls.length < n + 14 && page <= Math.ceil(n / 100); page++) {
  const posts = await (await fetch(`${wp}/wp-json/wp/v2/posts?per_page=${Math.min(100, n)}&page=${page}&_fields=slug`)).json();
  urls.push(...posts.map((p) => `${base}/${p.slug}/`));
}
for (let i = 0; i < urls.length; i += 4) for (const line of await Promise.all(urls.slice(i, i + 4).map(get))) console.log(line);
