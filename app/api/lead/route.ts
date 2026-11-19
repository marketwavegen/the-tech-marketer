// HANDOFF (2026-11-19): PROTOTYPE ONLY: appends leads to ttm-web/leads/leads.jsonl (hidden from the code graph by .graphifyignore; ttm-web has no git yet, so keep it out of any future repo). LEFT: send to the real destination (email / Google Sheet / CRM; owner has not chosen), validation, spam protection. Never commit leads.jsonl.
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Prototype: leads are appended to a local file. Production would send the same
// payload to a Google Sheet / email / CRM (config only, no form-plugin needed).
export async function POST(req: Request) {
  const data = await req.json();
  if (!data?.email || !data?.landing) return Response.json({ ok: false }, { status: 400 });
  const dir = path.join(process.cwd(), "leads");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, "leads.jsonl"), JSON.stringify({ ...data, at: new Date().toISOString() }) + "\n");
  return Response.json({ ok: true });
}
