// WordPress calls this when a post or page is published, updated or trashed (mu-plugin ttm-revalidate.php on the
// WordPress side). It marks all WordPress data stale: visitors keep getting the cached copy instantly while a fresh one
// is fetched in the background. Needs header x-revalidate-secret equal to env REVALIDATE_SECRET; off when that is unset.
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

function ok(given: string | null) {
  const want = process.env.REVALIDATE_SECRET ?? "";
  if (!want || !given || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}

export async function POST(req: NextRequest) {
  if (!ok(req.headers.get("x-revalidate-secret"))) return Response.json({ ok: false }, { status: 401 });
  let slug = "";
  try { slug = String(((await req.json()) as { slug?: unknown }).slug ?? "").toLowerCase().slice(0, 200); } catch {}
  revalidateTag("wp", "max");
  const memo = (globalThis as unknown as { __ttmKind?: Map<string, unknown> }).__ttmKind;
  if (memo) { if (slug) memo.delete(slug); else memo.clear(); }
  return Response.json({ ok: true, slug: slug || null });
}
