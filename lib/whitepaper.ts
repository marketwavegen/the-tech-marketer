// HANDOFF (2026-12-02): White-paper article helpers (workstream A). Reads the Elementor markup WordPress stores for a
// white paper and returns clean article blocks (headings, paragraphs, lists, images, tables, quotes). The MetForm lead
// form, scripts, styles and unknown widgets are dropped; the lead form is drawn by components/WhitePaperForm.tsx.
import { cacheLife, cacheTag } from "next/cache";
import { wp, FIELDS, strip, type Post } from "@/lib/wp";

// Elementor widgets whose content is article text. Everything else (forms, buttons, shortcodes, HTML, videos...) is skipped
// and reported in `skipped` so the owner can see what was not drawn.
const WIDGETS = new Set(["text-editor", "heading", "image", "icon-list", "divider", "image-box", "blockquote", "table", "theme-post-content", "toggle", "accordion"]);
const VOID = new Set(["img", "hr", "br"]);
const KEEP = new Set(["h2", "h3", "h4", "p", "ul", "ol", "li", "strong", "em", "b", "i", "a", "img", "figure", "figcaption", "blockquote", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "hr", "br", "sup", "sub"]);
const ATTRS: Record<string, string[]> = { a: ["href"], img: ["src", "srcset", "alt", "width", "height"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"] };
const ALIAS: Record<string, string> = { h1: "h2", h5: "h4", h6: "h4", dl: "ul", dt: "li", dd: "li" };

const TAG = /<!--[\s\S]*?-->|<(script|style|noscript|template|form|svg|iframe|button|select|textarea)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g;

function attr(tag: string, name: string) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[1] ?? m[2]) : undefined;
}
const esc = (s: string) => s.replace(/"/g, "&quot;").replace(/</g, "&lt;");
const safeUrl = (u: string) => /^(https?:|mailto:|\/(?!\/)|#)/i.test(u.trim().replace(/&#0*38;|&amp;/g, "&"));

export type WhitePaperBody = { blocks: string[]; items: { id: string; text: string }[]; ok: boolean; skipped: string[] };

export function parseWhitePaper(html: string): WhitePaperBody {
  // Older papers (2023-04 to 2025-04) hold a Formidable Forms shortcode that WordPress no longer renders: never show the raw text.
  html = html.replace(/\[\/?formidable[^\]]*\]/gi, "");
  const blocks: string[] = [];
  const skipped = new Set<string>();
  const divs: boolean[] = []; // one entry per open <div>: true when its subtree is skipped
  let skipDepth = 0;
  const stack: string[] = [];
  let cur = "";
  const push = () => { if (cur.trim()) blocks.push(cur); cur = ""; };
  let last = 0;
  let m: RegExpExecArray | null;
  TAG.lastIndex = 0;
  const text = (t: string) => {
    if (skipDepth > 0) return;
    if (!t.trim() && !stack.length) return;
    const clean = t.replace(/[<>]/g, "").replace(/[\p{Extended_Pictographic}\uFE0F\u20E3]\s*/gu, ""); // decorative emoji are not part of the house style
    if (!stack.length) cur += `<p>${clean.trim()}</p>`, push();
    else cur += clean;
  };
  while ((m = TAG.exec(html))) {
    text(html.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[3] === undefined) continue; // comment, script, style, form...
    const name = m[3].toLowerCase(), closing = m[2] === "/", open = m[0];
    if (name === "div" || name === "section") {
      if (closing) { if (divs.length && divs.pop()) skipDepth--; continue; }
      let skip = skipDepth > 0;
      const wt = attr(open, "data-widget_type")?.split(".")[0];
      if (!skip && wt && !WIDGETS.has(wt)) { skip = true; skipped.add(wt); }
      if (!skip && /metform|mf-/i.test(attr(open, "class") ?? "")) skip = true;
      if (m[5] !== "/") { divs.push(skip && skipDepth === 0 ? true : false); if (skip && skipDepth === 0) skipDepth++; }
      continue;
    }
    if (skipDepth > 0) continue;
    const tag = ALIAS[name] ?? name;
    if (!KEEP.has(tag)) continue;
    if (closing) {
      const i = stack.lastIndexOf(tag);
      if (i < 0) continue;
      while (stack.length > i) cur += `</${stack.pop()}>`;
      if (!stack.length) push();
      continue;
    }
    if (VOID.has(tag)) {
      if (tag === "img") {
        const src = attr(open, "src") ?? attr(open, "data-src") ?? attr(open, "data-lazy-src");
        if (!src || !safeUrl(src) || src.startsWith("data:")) continue;
        const a = (n: string) => { const v = attr(open, n); return v && (n !== "srcset" || safeUrl(v.split(/\s/)[0])) ? ` ${n}="${esc(v)}"` : ""; };
        const el = `<img src="${esc(src)}"${a("srcset")}${a("alt") || ' alt=""'}${a("width")}${a("height")} loading="lazy" decoding="async">`;
        if (stack.length) cur += el; else { cur = `<figure>${el}</figure>`; push(); }
      } else if (stack.length) cur += tag === "br" ? "<br>" : "";
      else if (tag === "hr") { cur = "<hr>"; push(); }
      continue;
    }
    // Block openers inside a <p>/<li>/<a> would nest badly: close nothing, just keep going.
    let out = `<${tag}`;
    for (const n of ATTRS[tag] ?? []) {
      const v = attr(open, n);
      if (v == null) continue;
      if (n === "href" && !safeUrl(v)) continue;
      out += ` ${n}="${esc(v)}"`;
    }
    if (tag === "a") out += ' rel="noopener noreferrer" target="_blank"';
    cur += out + ">";
    stack.push(tag);
  }
  text(html.slice(last));
  while (stack.length) cur += `</${stack.pop()}>`;
  push();

  // Bold-only paragraphs are the section headings ("INTRODUCTION", "Check 1 and 2: ..."): promote them.
  const out: string[] = [];
  for (const b of blocks) {
    const plain = strip(b, 1000);
    if (b === "<hr>") { if (out.length && out[out.length - 1] !== "<hr>") out.push(b); continue; }
    if (!plain || plain === " ") continue;
    if (/^<p>/.test(b) && !/<(img|a)\b/.test(b)) {
      const h = b.match(/^<p>\s*<(strong|b)>([\s\S]*?)<\/\1>\s*(?:<br>)?\s*<\/p>$/);
      if (h && plain.length <= 160 && !/[.!?]\s+\S/.test(plain)) {
        const caps = plain === plain.toUpperCase() && /[A-Z]/.test(plain);
        const tag = caps ? "h2" : "h3";
        out.push(`<${tag}>${h[2]}</${tag}>`);
        continue;
      }
    }
    out.push(b);
  }
  // Ids for the contents list.
  const items: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const blocksWithIds = out.map((b) => {
    const m = b.match(/^<(h[23])>([\s\S]*)<\/\1>$/);
    if (!m) return b;
    const t = strip(m[2], 120);
    let id = t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
    while (used.has(id)) id += "-2";
    used.add(id);
    items.push({ id, text: t });
    return `<${m[1]} id="${id}">${m[2]}</${m[1]}>`;
  });
  const words = strip(blocksWithIds.join(" "), 1e6).split(/\s+/).filter(Boolean).length;
  return { blocks: blocksWithIds, items, ok: blocksWithIds.length >= 1 && words >= 25, skipped: [...skipped] };
}

// Newest white papers other than this one (for the "More white papers" strip).
export async function getMoreWhitePapers(excludeId: number, n = 3) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const { data: cat } = await wp<{ id: number }[]>(`/categories?slug=white-paper&_fields=id`);
  if (!cat[0]) return [];
  const { data } = await wp<Post[]>(`/posts?categories=${cat[0].id}&per_page=${n + 1}&exclude=${excludeId}&_embed=1&_fields=${FIELDS}`);
  return data.slice(0, n);
}
