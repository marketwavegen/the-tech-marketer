"use client";
// HANDOFF (2026-11-19): DEMO form for lib/landings.ts only. Not for production: real forms stay MetForm on WordPress.
import { useState } from "react";

const COUNTRIES = ["United States", "Canada", "United Kingdom", "Germany", "France", "India", "Australia", "Singapore", "Other"];

export default function LeadForm({ landing, options, button, thanks, title, intro }: {
  landing: string; options: string[]; button: string; thanks: string; title: string; intro: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { landing };
    fd.forEach((v, k) => { body[k] = v; });
    try {
      const r = await fetch("/api/lead/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  }

  if (state === "done") return <div className="lp-card"><h2>{title}</h2><p className="ok">{thanks}</p></div>;

  return (
    <form className="lp-card" onSubmit={onSubmit}>
      <h2>{title}</h2>
      <p className="muted">{intro}</p>
      <div className="row">
        <label>First Name *<input name="first_name" required placeholder="First Name" autoComplete="given-name" /></label>
        <label>Last Name *<input name="last_name" required placeholder="Last Name" autoComplete="family-name" /></label>
      </div>
      <label>Email Address *<input name="email" type="email" required placeholder="ex. name@example.com" autoComplete="email" /></label>
      <label>Company *<input name="company" required placeholder="Company Name" autoComplete="organization" /></label>
      <label>Position / Title *<input name="position" required placeholder="Position / Job Title" /></label>
      <div className="row">
        <label>Zip/Postal Code *<input name="zip" required placeholder="Zip/Postal Code" autoComplete="postal-code" /></label>
        <label>Country *
          <select name="country" required defaultValue=""><option value="" disabled>Select</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
        </label>
      </div>
      <fieldset>
        <legend>How can our expert team support you? *</legend>
        {options.map((o, i) => (
          <label key={o} className="opt"><input type="radio" name="support" value={o} required={i === 0} /> {o}</label>
        ))}
      </fieldset>
      <label className="opt"><input type="checkbox" name="consent" required /> I agree to be contacted and to the privacy policy. *</label>
      <button disabled={state === "sending"}>{state === "sending" ? "Sending…" : button}</button>
      {state === "error" && <p className="err">Something went wrong. Please try again.</p>}
    </form>
  );
}
