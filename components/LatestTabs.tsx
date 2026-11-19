"use client";
// HANDOFF (2026-11-19): "Latest" section with topic tabs (Latest, Technology, Business, AI). All four lists are fetched on the server and passed in, so switching tabs needs no request. No "Following" tab: the site has no reader accounts.
import { useState, type ReactNode } from "react";
import Link from "next/link";

export type Tab = { key: string; label: string; href: string; rows: ReactNode };

export default function LatestTabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  const cur = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <section aria-labelledby="latest-h">
      <div className="sec-title">
        <h2 id="latest-h" style={{ font: "inherit", margin: 0 }}>Latest</h2>
        <div className="tabs" role="tablist" aria-label="Filter latest stories">
          {tabs.map((t) => (
            <button key={t.key} type="button" role="tab" id={`tab-${t.key}`} aria-selected={t.key === cur.key} aria-controls="latest-panel" onClick={() => setActive(t.key)}>{t.label}</button>
          ))}
        </div>
      </div>
      <div id="latest-panel" role="tabpanel" aria-labelledby={`tab-${cur.key}`}>{cur.rows}</div>
      {cur.href && <Link className="btn btn-outline more-btn" href={cur.href}>More {cur.label} stories</Link>}
    </section>
  );
}
