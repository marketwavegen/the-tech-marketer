// HANDOFF (2026-12-09): Story cards in the old site's (Foxiz) look: Oswald titles, small uppercase category with a
// coloured dot, "By thetechmarketer · 2 hours ago" meta. Grid = image on top; List = text left, image right; Big = large lead.
import Link from "next/link";
import Cover from "@/components/Cover";
import TimeAgo from "@/components/TimeAgo";
import { Post, featured, strip, summary, timeAgo, primaryCategory, postHref, authorName } from "@/lib/wp";

export function CatLabel({ p }: { p: Post }) {
  const c = primaryCategory(p);
  if (!c) return null;
  return <Link href={`/category/${c.slug}/`} className="c-cat">{c.name}</Link>;
}

export function CMeta({ p }: { p: Post }) {
  return (
    <span className="c-meta">
      By <strong>{authorName(p) ?? "thetechmarketer"}</strong>
      <span className="c-dot" aria-hidden="true">·</span>
      <TimeAgo date={p.date} gmt={p.date_gmt} label={timeAgo(p.date)} />
    </span>
  );
}

type Opts = { p: Post; excerpt?: number; size?: "s" | "m" | "l" | "xl"; priority?: boolean; sizes?: string; dark?: boolean };

export function GridCard({ p, excerpt = 0, size = "m", priority = false, sizes = "(max-width:700px) 100vw, 400px" }: Opts) {
  const f = featured(p);
  const href = postHref(p);
  return (
    <article className={`c-grid c-${size}`}>
      <Link href={href} className="c-img" tabIndex={-1} aria-hidden="true">
        {f ? <Cover f={f} className="img-32" sizes={sizes} priority={priority} alt="" /> : <div className="img-32 ph" />}
      </Link>
      <div className="c-body">
        <CatLabel p={p} />
        <h3 className="c-title"><Link href={href}>{strip(p.title.rendered, 160)}</Link></h3>
        {excerpt > 0 && <p className="c-exc">{summary(p.excerpt.rendered, excerpt)}</p>}
        <CMeta p={p} />
      </div>
    </article>
  );
}

export function ListCard({ p, excerpt = 0, sizes = "(max-width:700px) 40vw, 200px" }: Opts) {
  const f = featured(p);
  const href = postHref(p);
  return (
    <article className="c-list">
      <div className="c-body">
        <CatLabel p={p} />
        <h3 className="c-title"><Link href={href}>{strip(p.title.rendered, 140)}</Link></h3>
        {excerpt > 0 && <p className="c-exc">{summary(p.excerpt.rendered, excerpt)}</p>}
        <CMeta p={p} />
      </div>
      <Link href={href} className="c-img" tabIndex={-1} aria-hidden="true">
        {f ? <Cover f={f} className="img-32" sizes={sizes} alt="" /> : <div className="img-32 ph" />}
      </Link>
    </article>
  );
}

export function SmallItem({ p, excerpt = 0 }: Opts) {
  const href = postHref(p);
  return (
    <article className="c-small">
      <h3 className="c-title"><Link href={href}>{strip(p.title.rendered, 120)}</Link></h3>
      {excerpt > 0 && <p className="c-exc">{summary(p.excerpt.rendered, excerpt)}</p>}
      <CMeta p={p} />
    </article>
  );
}

export function BlockHead({ title, href, more = "All Stories" }: { title: string; href?: string; more?: string }) {
  return (
    <div className="c-bh">
      <h2><span className="c-bh-dot" aria-hidden="true" />{title}</h2>
      {href && <Link href={href}>{more} <span aria-hidden="true">→</span></Link>}
    </div>
  );
}
