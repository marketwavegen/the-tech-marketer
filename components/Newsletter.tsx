"use client";
// HANDOFF (2026-11-19): Newsletter sign-up, two looks: "band" (full-width blue, homepage) and "box" (grey, articles). Posts to /api/lead (local file). LEFT: connect a real newsletter service (open question: where leads go).
import { useState } from "react";

export default function Newsletter({ variant = "box" }: { variant?: "band" | "box" }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const email = String(new FormData(e.currentTarget).get("email"));
    try {
      const r = await fetch("/api/lead/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ landing: "newsletter", email }) });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  }
  const id = `nl-${variant}`;
  const body = state === "done"
    ? <p className="nl-msg ok" role="status">Thanks, you are on the list.</p>
    : (
      <form className="nl-form" onSubmit={onSubmit}>
        <label htmlFor={id} className="sr-only">Email address</label>
        <input id={id} name="email" type="email" required placeholder="Enter your email" autoComplete="email" />
        <button disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Subscribe"}</button>
        {state === "error" && <p className="nl-msg err" role="alert">That did not go through. Please try again.</p>}
      </form>
    );
  if (variant === "band") {
    return (
      <section className="nl-band" id="newsletter" aria-labelledby="nl-band-h">
        <div className="wrap"><h2 id="nl-band-h">Technology and marketing news, once a week.</h2>{body}</div>
      </section>
    );
  }
  return (
    <section className="nl-box" aria-labelledby="nl-box-h">
      <h2 id="nl-box-h">Technology and marketing news, once a week.</h2>
      {body}
    </section>
  );
}
