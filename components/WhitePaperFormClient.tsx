"use client";
// Workstream B: the interactive part of the white-paper lead form (adjunct file of WhitePaperForm.tsx).
import { useId, useRef, useState } from "react";
import type { FormDef, FieldDef } from "@/lib/whitepaperForm";
import { validate } from "@/lib/whitepaperForm";

type Status = "idle" | "sending" | "done" | "error";
type Reply = { ok?: boolean; message?: string; redirect?: string; hideForm?: boolean; errors?: string[]; fieldErrors?: Record<string, string>; fallback?: boolean };

const AUTOCOMPLETE: Record<string, string> = { "mf-first-name": "given-name", "mf-last-name": "family-name", "mf-email": "email", "mf-company-name": "organization", "mf-job-title": "organization-title", Job_Title: "organization-title", "mf-country-region": "country-name", Country___Region: "country" };

export default function WhitePaperFormClient({ def, slug, originalHref }: { def: FormDef; slug: string; originalHref: string }) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState<string[]>([]);
  const [fallback, setFallback] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const id = (f: FieldDef) => `${uid}-${f.name}`;

  function read() {
    const fd = new FormData(formRef.current!);
    const values: Record<string, string> = {};
    for (const f of def.fields) {
      const v = fd.get(f.name);
      values[f.name] = f.kind === "checkbox" ? (v ? f.value : "") : typeof v === "string" ? v : "";
    }
    return { values, website: String(fd.get("website") ?? "") };
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const { values, website } = read();
    const found = validate(def, values);
    setErrors(found);
    setGeneral([]);
    if (Object.keys(found).length) {
      const first = def.fields.find((f) => found[f.name]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/whitepaper-form/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, values, website }) });
      const data: Reply = await res.json().catch(() => ({}));
      if (data.ok) {
        setReply(data);
        setStatus("done");
        if (data.redirect) setTimeout(() => { window.location.href = data.redirect!; }, 1500);
      } else {
        setErrors(data.fieldErrors ?? {});
        setGeneral(data.errors?.length ? data.errors : Object.keys(data.fieldErrors ?? {}).length ? [] : ["Something went wrong. Please try again."]);
        setFallback(!!data.fallback);
        setStatus("error");
      }
    } catch {
      setGeneral(["Something went wrong. Please check your connection and try again."]);
      setFallback(true);
      setStatus("error");
    }
  }

  if (status === "done" && reply) {
    return (
      <div className="wpf wpf-done" role="status">
        <p className="wpf-done-msg">{reply.message || "Thank you. Your request has been sent."}</p>
        {reply.redirect && <p><a href={reply.redirect}>Continue</a></p>}
      </div>
    );
  }

  const count = Object.keys(errors).length;
  return (
    <form ref={formRef} className="wpf" onSubmit={onSubmit} noValidate aria-label="White paper request form">
      <p className="wpf-req">All fields are required.</p>
      {(general.length > 0 || count > 0) && (
        <div className="wpf-alert" role="alert">
          {general.map((g) => <p key={g}>{g}</p>)}
          {count > 0 && <p>Please correct the {count === 1 ? "field" : `${count} fields`} marked below.</p>}
          {fallback && <p><a href={originalHref}>Open the form on the original page</a></p>}
        </div>
      )}
      <div className="wpf-grid">
        {def.fields.map((f) => {
          const err = errors[f.name];
          const errId = `${id(f)}-err`;
          if (f.kind === "checkbox") {
            return (
              <div key={f.name} className="wpf-field wpf-full wpf-consent">
                <label className="wpf-check">
                  <input type="checkbox" name={f.name} value={f.value} defaultChecked={f.checked} required aria-required="true" aria-invalid={!!err} aria-describedby={`${uid}-notice${err ? ` ${errId}` : ""}`} />
                  <span>
                    <span className="wpf-star" aria-hidden="true">*</span>
                    <span id={`${uid}-notice`}>{def.notice.map((s, i) => s.href ? <a key={i} href={s.href} target="_blank" rel="noopener">{s.text}</a> : <span key={i}>{s.text}</span>)}</span>
                  </span>
                </label>
                {err && <span id={errId} className="wpf-err">{err}</span>}
              </div>
            );
          }
          const common = { id: id(f), name: f.name, required: true, "aria-required": true as const, "aria-invalid": !!err, "aria-describedby": err ? errId : undefined, autoComplete: AUTOCOMPLETE[f.name] };
          return (
            <div key={f.name} className={`wpf-field${f.kind === "email" || f.kind === "select" ? " wpf-full" : ""}`}>
              <label htmlFor={id(f)}>{f.label}<span className="wpf-star" aria-hidden="true"> *</span></label>
              {f.kind === "select" ? (
                <select {...common} defaultValue="">
                  <option value="" disabled>{f.options.find((o) => o.disabled)?.label || "Select"}</option>
                  {f.options.filter((o) => !o.disabled).map((o) => <option key={o.value + o.label} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input {...common} type={f.kind} placeholder={f.placeholder} maxLength={300} />
              )}
              {err && <span id={errId} className="wpf-err">{err}</span>}
            </div>
          );
        })}
      </div>
      <div className="wpf-hp" aria-hidden="true">
        <label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <button type="submit" className="wpf-submit" disabled={status === "sending"}>{status === "sending" ? "Sending..." : def.button}</button>
      <p className="wpf-alt"><a href={originalHref}>Open the form on the original page</a></p>
    </form>
  );
}
