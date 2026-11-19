// Shown for unknown addresses. proxy.ts returns it with a real 404 status.
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingBlock: "64px 80px", maxWidth: 720 }}>
      <span className="kicker">Page not found</span>
      <h1 className="serif" style={{ fontSize: 36, lineHeight: "42px", fontWeight: 700, margin: "8px 0 12px" }}>We could not find that page.</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 18, margin: "0 0 24px" }}>The address may be mistyped, or the story may have moved.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link className="btn" href="/">Go to the homepage</Link>
        <Link className="btn btn-outline" href="/category/technology/">Latest technology news</Link>
      </div>
    </div>
  );
}
