// Workstream B: server side of the white-paper lead form. It does NOT store or mail anything itself. It re-reads the
// form definition from WordPress, validates, then forwards the entry to MetForm's own endpoint
// (`/wp-json/metform/v1/entries/insert/<form id>`), so entry storage, notification e-mails, integrations and the
// success message / redirect (PDF delivery) stay exactly as configured in WordPress.
import { WP, getPostBySlug } from "@/lib/wp";
import { insertUrl, parseForm, pickNonces, validate, type FormDef, type Values } from "@/lib/whitepaperForm";

type Nonces = { wpNonce: string; formNonce: string; at: number };
let nonceCache: Nonces | null = null; // MetForm nonces are site wide (same on every paper) and valid for hours
const NONCE_TTL = 20 * 60_000;

async function getNonces(slug: string, formId: string, force = false) {
  if (!force && nonceCache && Date.now() - nonceCache.at < NONCE_TTL) return nonceCache;
  const res = await fetch(`${WP}/${encodeURIComponent(slug)}/`, { cache: "no-store", headers: { accept: "text/html" } });
  if (!res.ok) return null;
  const n = pickNonces(await res.text(), formId);
  if (!n) return null;
  nonceCache = { ...n, at: Date.now() };
  return nonceCache;
}

// Small per-instance brake against floods (the real spam defence stays in WordPress).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 8;
}

const errorsOf = (e: unknown): string[] => {
  if (!e) return [];
  if (typeof e === "string") return [e];
  if (Array.isArray(e)) return e.map(String);
  if (typeof e === "object") return Object.values(e as Record<string, unknown>).map(String);
  return [];
};
const text = (s: unknown) => String(s ?? "").replace(/<[^>]*>/g, "").trim();

async function forward(def: FormDef, values: Values, n: Nonces, ip: string, ua: string) {
  const body = new FormData();
  for (const f of def.fields) body.append(f.name, (values[f.name] ?? "").trim());
  body.append("form_nonce", n.formNonce);
  const res = await fetch(insertUrl(WP, def.formId), {
    method: "POST",
    headers: {
      "X-WP-Nonce": n.wpNonce, "X-Forwarded-For": ip, "X-TTM-Client-IP": ip, "user-agent": ua,
      // Only meaningful once research/wp-form-embed/ttm-form-embed.php is installed and the same secret is set in wp-config.php.
      ...(process.env.TTM_FORWARD_SECRET ? { "X-TTM-Secret": process.env.TTM_FORWARD_SECRET } : {}),
    },
    body,
    cache: "no-store",
  });
  let json: { status?: boolean; data?: { message?: string; redirect_to?: string; hide_form?: boolean }; error?: unknown; code?: string; message?: string } = {};
  try { json = await res.json(); } catch { /* not JSON */ }
  return { httpStatus: res.status, json };
}

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return Response.json({ ok: false, errors: ["Too many attempts. Please wait a few minutes and try again."] }, { status: 429 });

  let input: { slug?: unknown; values?: unknown; website?: unknown };
  try { input = await req.json(); } catch { return Response.json({ ok: false, errors: ["Bad request."] }, { status: 400 }); }
  const slug = typeof input.slug === "string" ? input.slug : "";
  if (!/^[a-z0-9-]{1,200}$/.test(slug) || typeof input.values !== "object" || !input.values) return Response.json({ ok: false, errors: ["Bad request."] }, { status: 400 });
  if (input.website) return Response.json({ ok: true, message: "" }); // honeypot filled: pretend success, send nothing

  const post = await getPostBySlug(slug);
  const def = post ? parseForm(post.content.rendered) : null;
  if (!post || !def) return Response.json({ ok: false, errors: ["This form is not available here."], fallback: true }, { status: 404 });

  const values: Values = {};
  for (const [k, v] of Object.entries(input.values as Record<string, unknown>)) if (typeof v === "string") values[k] = v;
  const fieldErrors = validate(def, values);
  if (Object.keys(fieldErrors).length) return Response.json({ ok: false, fieldErrors, errors: [] }, { status: 422 });

  const ua = req.headers.get("user-agent") ?? "";
  let n = await getNonces(slug, def.formId);
  if (!n) return Response.json({ ok: false, errors: ["The form could not be reached right now."], fallback: true }, { status: 502 });
  let r = await forward(def, values, n, ip, ua);
  if (r.httpStatus === 403 || r.json.code === "rest_cookie_invalid_nonce") {
    n = await getNonces(slug, def.formId, true); // nonce expired: fetch a fresh one once
    if (n) r = await forward(def, values, n, ip, ua);
  }
  if (r.json.status === true) {
    const redirect = text(r.json.data?.redirect_to);
    return Response.json({ ok: true, message: text(r.json.data?.message), redirect: /^https?:\/\//i.test(redirect) ? redirect : "", hideForm: !!r.json.data?.hide_form });
  }
  const errors = errorsOf(r.json.error).map(text).filter(Boolean);
  const upstreamDown = !r.json.status && r.httpStatus >= 500;
  return Response.json({ ok: false, errors: errors.length ? errors : ["Something went wrong. Please try again."], fallback: upstreamDown || r.httpStatus >= 400 }, { status: r.httpStatus >= 400 ? 502 : 400 });
}
