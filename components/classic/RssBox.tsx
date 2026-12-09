// HANDOFF (2026-12-09): "Latest News" RSS list like the old site's Feedzy widget (thumbnail left, title, author, summary).
/* eslint-disable @next/next/no-img-element */
import { getFeed } from "@/lib/rss";

export default async function RssBox({ url, max = 7, title = "Latest News" }: { url: string; max?: number; title?: string }) {
  const items = await getFeed(url, max);
  if (!items.length) return null;
  return (
    <section className="c-rss" aria-label={title}>
      <h2 className="c-widget-h">{title}</h2>
      <ul>
        {items.map((it) => (
          <li key={it.link}>
            {it.image && <a className="c-rss-img" href={it.link} target="_blank" rel="noopener"><img src={it.image} alt="" width={150} height={150} loading="lazy" decoding="async" /></a>}
            <a className="c-rss-t" href={it.link} target="_blank" rel="noopener">{it.title}</a>
            {it.author && <span className="c-rss-by">by {it.author}</span>}
            <p>{it.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
