"use client";
import { useEffect, useState } from "react";

// The server renders the fixed date (pages stay cacheable). After mount, posts under 48 hours old
// switch to "2 hours ago" and refresh every minute; older posts keep the date.
function rel(gmt: string, now: number) {
  const diff = now - Date.parse(gmt + "Z");
  if (!(diff >= 0 || diff > -120_000) || diff >= 48 * 3_600_000) return null;
  const m = Math.max(0, Math.floor(diff / 60_000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  return `${h} hour${h === 1 ? "" : "s"} ago`;
}

export default function TimeAgo({ date, gmt, label }: { date: string; gmt?: string; label: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!gmt) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [gmt]);
  const text = gmt && now !== null ? rel(gmt, now) : null;
  return <time dateTime={gmt ? gmt + "Z" : date} suppressHydrationWarning>{text ?? label}</time>;
}
