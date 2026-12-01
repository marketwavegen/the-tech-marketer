"use client";
// Filters the white papers shown on this page by title or sponsor. Not a site-wide search (there is none yet).
import { useState } from "react";

export default function LibrarySearch() {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState<number | null>(null);
  function filter(v: string) {
    setQ(v);
    const term = v.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll<HTMLElement>("#wp-grid .wp-item").forEach((el) => {
      const hit = !term || (el.dataset.q ?? el.textContent ?? "").toLowerCase().includes(term);
      el.hidden = !hit;
      if (hit) n++;
    });
    setShown(term ? n : null);
  }
  return (
    <>
    <div className="toolbar">
      <div className="search">
        <label htmlFor="lib-q" className="sr-only">Search white papers on this page</label>
        <input id="lib-q" type="search" value={q} onChange={(e) => filter(e.target.value)} placeholder="Search white papers on this page" />
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </div>
      <span className="sort" role="status">Sort: <strong>Newest</strong>{shown !== null && ` · ${shown} match${shown === 1 ? "" : "es"} on this page`}</span>
    </div>
    {shown === 0 && <p className="lib-empty" role="status">No white papers on this page match &ldquo;{q.trim()}&rdquo;. Try another word, or use the page links below.</p>}
    </>
  );
}
