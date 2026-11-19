// HANDOFF (2026-11-19): White-paper cards for the 2026 design. Links go to WordPress (MetForm lead forms live there). Sponsor is split off the title (" – Sponsor"); no page counts (not in the data).
import Image from "next/image";
import { Post, featured, summary as fullSentences, splitSponsor, postHref, timeAgo } from "@/lib/wp";

const summary = (p: Post) => fullSentences(p.excerpt.rendered.replace(/^\s*<p>\s*Introduction\s*/i, "<p>"), 220);

// Dark homepage band card.
export function WhitePaperDark({ p }: { p: Post }) {
  const f = featured(p);
  const { title, sponsor } = splitSponsor(p.title.rendered);
  return (
    <article className="wp-dark">
      {f ? <Image className="img-32" src={f.src} alt="" width={615} height={410} sizes="(max-width:700px) 80vw, 300px" /> : <div className="img-32 ph" />}
      {sponsor && <span className="kicker">{sponsor}</span>}
      <h3>{title}</h3>
      <a className="btn-ghost" href={postHref(p)}>Get the white paper</a>
    </article>
  );
}

// Library grid item.
export default function WhitePaperCard({ p }: { p: Post }) {
  const f = featured(p);
  const { title, sponsor } = splitSponsor(p.title.rendered);
  return (
    <article className="wp-item">
      <a href={postHref(p)} tabIndex={-1} aria-hidden="true">
        {f ? <Image className="img-32" src={f.src} alt="" width={615} height={410} sizes="(max-width:700px) 100vw, (max-width:960px) 50vw, 400px" /> : <div className="img-32 ph" />}
      </a>
      {sponsor && <span className="kicker" style={{ marginTop: 6 }}>{sponsor}</span>}
      <h3><a href={postHref(p)}>{title}</a></h3>
      <span className="meta">{timeAgo(p.date)}</span>
      <a className="text-link" href={postHref(p)}>Get the white paper →</a>
    </article>
  );
}

// Featured (newest) white paper at the top of the library.
export function WhitePaperFeatured({ p }: { p: Post }) {
  const f = featured(p);
  const { title, sponsor } = splitSponsor(p.title.rendered);
  return (
    <article className="featured">
      {f ? <Image className="img-32" src={f.src} alt="" width={1230} height={820} sizes="(max-width:700px) 100vw, 680px" priority /> : <div className="img-32 ph" />}
      <div>
        {sponsor && <span className="kicker">{sponsor}</span>}
        <h2>{title}</h2>
        <p>{summary(p)}</p>
        <p className="meta" style={{ marginBottom: 16 }}>{timeAgo(p.date)}</p>
        <a className="btn" href={postHref(p)}>Get the white paper</a>
      </div>
    </article>
  );
}
