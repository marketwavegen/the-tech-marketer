// Workstream B: reads the MetForm lead-form definition out of a white paper's rendered Elementor content.
// Pure functions (no React, no I/O) so they can be tested in plain node. The form is NEVER trusted from the browser:
// the API route re-reads it from WordPress by slug.
//
// MetForm renders its form as a preact template inside <script type="text/mf" class="mf-template">. Every field is an
// Elementor widget (mf-text, mf-email, mf-select, mf-checkbox, mf-button). We read name, label, placeholder, required
// flag, e-mail rule, select options and the privacy paragraph. Anything we do not recognise makes parseForm return
// null, and the page then shows only the "Open the form on the original page" link (fail safe, never a broken form).

export type FieldDef =
  | { kind: "text" | "email"; name: string; label: string; placeholder: string; required: boolean; message: string; pattern?: string; patternMessage?: string; formatMessage?: string }
  | { kind: "select"; name: string; label: string; placeholder: string; required: boolean; message: string; options: { label: string; value: string; disabled: boolean }[] }
  | { kind: "checkbox"; name: string; label: string; required: boolean; message: string; value: string; checked: boolean };

export type Segment = { text: string; href?: string };
export type FormDef = {
  formId: string;
  fields: FieldDef[];
  /** The privacy paragraph shown under the consent checkbox, split into plain text and links. */
  notice: Segment[];
  button: string;
};

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#039": "'", "#8211": "–", "#8217": "’" };
export function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
    if (k.startsWith("#") && /^#\d+$/.test(k)) return String.fromCodePoint(parseInt(k.slice(1), 10));
    return ENT[k] ?? m;
  });
}

const clean = (s: string) => decodeEntities(s).replace(/\s+/g, " ").trim();
const decodeCall = (s: string | undefined) => clean(s?.match(/decodeEntities\(`([^`]*)`\)/)?.[1] ?? "");

export function hasForm(html: string) {
  return html.includes('class="mf-form-wrapper"') && html.includes("mf-template");
}

function validationOf(w: string) {
  const m = w.match(/activateValidation\((\{[^}]*\})\s*(?:,\s*el\s*)?\)/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]) as { message?: string; emailMessage?: string; required?: boolean; type?: string; expression?: string };
  } catch {
    return null;
  }
}

function noticeOf(w: string): Segment[] {
  const p = w.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "";
  const flat = (x: string) => decodeEntities(x.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ");
  const out: Segment[] = [];
  let last = 0;
  for (const m of p.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    if (m.index > last) out.push({ text: flat(p.slice(last, m.index)) });
    out.push({ text: flat(m[2]).trim(), href: decodeEntities(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < p.length) out.push({ text: flat(p.slice(last)) });
  if (out.length) { out[0].text = out[0].text.trimStart(); out[out.length - 1].text = out[out.length - 1].text.trimEnd(); }
  return out.filter((s) => s.text !== "");
}

export function parseForm(html: string): FormDef | null {
  if (!hasForm(html)) return null;
  const formId = html.match(/class="mf-form-wrapper"[\s\S]*?data-form-id="(\d+)"/)?.[1];
  if (!formId) return null;
  const tpl = html.slice(html.indexOf("mf-template"));
  const parts = tpl.split(/(?=<div className="elementor-element [^"]*elementor-widget )/).slice(1);
  const fields: FieldDef[] = [];
  let notice: Segment[] = [];
  let button = "";
  for (const w of parts) {
    const type = w.match(/data-widget_type="([a-z-]+)\.default"/)?.[1];
    if (!type) continue;
    if (type === "text-editor") { notice = noticeOf(w); continue; }
    if (type === "mf-button") { button = decodeCall(w.match(/metform-submit-btn[^>]*>[\s\S]*?(decodeEntities\(`[^`]*`\))/)?.[1]); continue; }
    if (!type.startsWith("mf-")) continue;
    const name = w.match(/\sname="([^"]+)"/)?.[1];
    if (!name) return null;
    const v = validationOf(w);
    const label = decodeCall(w.match(/<label className="mf-input-label"[\s\S]*?(decodeEntities\(`[^`]*`\))/)?.[1]);
    // Owner rule: every lead-form question is required until the owner says otherwise. (On the 2025-12 to 2026-08 forms
    // WordPress marks Country as optional; here it is required everywhere.)
    const required = true;
    const message = v?.type === "by_expresssion_based" ? "This field is required." : clean(v?.message ?? "This field is required.");
    if (type === "mf-text" || type === "mf-email") {
      const placeholder = decodeCall(w.match(/placeholder="(\$\{[^}]*\})/)?.[1]);
      const f: FieldDef = { kind: type === "mf-email" ? "email" : "text", name, label, placeholder, required, message };
      if (v?.type === "by_expresssion_based" && v.expression) {
        // MetForm stores the rule with doubled backslashes inside the JSON; JSON.parse already unescaped once.
        f.pattern = v.expression.replace(/\\\\/g, "\\");
        f.patternMessage = clean(v.message ?? "");
        f.formatMessage = clean(v.emailMessage ?? "Please enter a valid email address.");
      }
      fields.push(f);
    } else if (type === "mf-select") {
      const raw = w.match(/options=\$\{(\[[\s\S]*?\])\}/)?.[1];
      if (!raw) return null;
      let options: { label: string; value: string; disabled: boolean }[];
      try { options = (JSON.parse(raw) as { label: string; value: string; isDisabled: boolean }[]).map((o) => ({ label: clean(o.label), value: o.value, disabled: !!o.isDisabled })); } catch { return null; }
      fields.push({ kind: "select", name, label, placeholder: "", required, message, options });
    } else if (type === "mf-checkbox") {
      const value = w.match(/<input type="checkbox"[\s\S]*?value="([^"]*)"/)?.[1] ?? "";
      fields.push({ kind: "checkbox", name, label, required, message, value, checked: /defaultChecked="1"/.test(w) });
    } else {
      return null; // a widget we do not know how to submit faithfully
    }
  }
  if (!fields.length || !button) return null;
  return { formId, fields, notice, button };
}

/**
 * Older white papers have no lead form, only a download button (59 of 346 on 2026-12-09: an Elementor or block button
 * linking to a PDF/Word file in wp-content/uploads or /whitepapers/). Returns that link, made relative when it points at
 * this site (the proxy passes dotted file paths to WordPress, so the file is served from the same address), else as is.
 */
export function downloadLink(html: string): string | null {
  const anchors = html.match(/<a\b[^>]*>/gi) ?? [];
  let href: string | null = null;
  for (const a of anchors) {
    const h = a.match(/\shref="([^"]+)"/i)?.[1];
    if (!h) continue;
    const isButton = /class="[^"]*(elementor-button|wp-block-button__link)[^"]*"/i.test(a);
    const isFile = /\/(wp-content\/uploads|whitepapers)\/[^"?#]+\.(pdf|docx?|pptx?|xlsx?|zip)(\?|#|$)/i.test(h);
    if (isButton || isFile) { href = decodeEntities(h); if (isFile) break; }
  }
  if (!href) return null;
  try {
    const u = new URL(href, "https://thetechmarketer.com");
    const own = new Set(["thetechmarketer.com", "www.thetechmarketer.com"]);
    try { if (process.env.WP_URL) own.add(new URL(process.env.WP_URL).hostname); } catch {}
    if (own.has(u.hostname)) return u.pathname + u.search; // same site: the proxy hands /wp-content/ and file folders to WordPress
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Public mapping of MetForm's own `/entries/insert/<id>` URL to the WordPress we are configured for. */
export function insertUrl(wpBase: string, formId: string) {
  return `${wpBase}/wp-json/metform/v1/entries/insert/${encodeURIComponent(formId)}`;
}

export function pickNonces(html: string, formId: string) {
  const re = new RegExp(`data-form-id="${formId}"[\\s\\S]{0,400}?data-wp-nonce="([a-z0-9]+)"[\\s\\S]{0,80}?data-form-nonce="([a-z0-9]+)"`);
  const m = html.match(re);
  return m ? { wpNonce: m[1], formNonce: m[2] } : null;
}

export type Values = Record<string, string>;

/** Server side check, same rules as the browser. Returns field name -> message. */
export function validate(def: FormDef, values: Values) {
  const errors: Record<string, string> = {};
  for (const f of def.fields) {
    const v = (values[f.name] ?? "").trim();
    if (f.required && (f.kind === "checkbox" ? v !== f.value : v === "")) { errors[f.name] = f.message; continue; }
    if (f.kind === "email" && v) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[f.name] = f.formatMessage || "Please enter a valid email address.";
      else if (f.pattern) {
        try { if (!new RegExp(f.pattern, "i").test(v)) errors[f.name] = f.patternMessage || f.formatMessage || f.message; } catch { /* unusable rule: WordPress still enforces its own */ }
      }
    }
    if (f.kind === "select" && v && !f.options.some((o) => !o.disabled && o.value === v)) errors[f.name] = f.message;
    if ((f.kind === "text" || f.kind === "email") && v.length > 300) errors[f.name] = "That entry is too long.";
  }
  return errors;
}
