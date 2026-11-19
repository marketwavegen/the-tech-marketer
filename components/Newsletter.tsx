"use client";
// HANDOFF (2026-11-19): Posts to /api/lead (local file). LEFT: connect a real newsletter service.
import { useState } from "react";

export default function Newsletter() {
  const [done, setDone] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    const r = await fetch("/api/lead/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ landing: "newsletter", email }) });
    setDone(r.ok);
  }
  return (
    <form className="newsletter" onSubmit={onSubmit}>
      <strong>Get the weekly briefing</strong>
      <p>Technology and marketing news, once a week.</p>
      {done ? <p className="ok">Thanks, you are on the list.</p> : (
        <div className="nl-row">
          <input name="email" type="email" required placeholder="you@company.com" aria-label="Email address" />
          <button>Subscribe</button>
        </div>
      )}
    </form>
  );
}
