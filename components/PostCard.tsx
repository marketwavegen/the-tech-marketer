// HANDOFF (2026-12-01): Story pieces. LeadStory = big lead; PostCard = grid card (also the 2x2 top grid); Headline = compact row with thumbnail; RankedItem = numbered row with thumbnail (Most Read). Bylines show only for named authors (authorName). All covers 3:2.
import Link from "next/link";
import Cover from "./Cover";
import TimeAgo from "./TimeAgo";
import { Post, featured, strip, summary, timeAgo, primaryCategory, postHref, authorName } from "@/lib/wp";

// "By Jane Doe · Nov 18, 2026", or just the date for the house account.
export function Meta({ p }: { p: Post }) {
  const a = authorName(p);
  return <span className="meta">{a && <>By <strong className="by">{a}</strong> · </>}<TimeAgo date={p.date} gmt={p.date_gmt} label={timeAgo(p.date)} /></span>;
}

export function LeadStory({ p }: { p: Post }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className="lead">
      <Link href={postHref(p)}>
        {f ? <Cover f={f} className="img-32" sizes="(max-width:960px) 100vw, 860px" priority /> : <div className="img-32 ph" />}
        <div className="b">
          {cat && <span className="kicker">{cat.name}</span>}
          <h2>{strip(p.title.rendered, 160)}</h2>
          <p className="dek">{summary(p.excerpt.rendered, 200)}</p>
          <Meta p={p} />
        </div>
      </Link>
    </article>
  );
}

export default function PostCard({ p, compact = false, priority = false }: { p: Post; compact?: boolean; priority?: boolean }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className={compact ? "card compact" : "card"}>
      <Link href={postHref(p)}>
        {f ? <Cover f={f} className="img-32" sizes={compact ? "(max-width:960px) 50vw, 200px" : "(max-width:700px) 100vw, 300px"} priority={priority} /> : <div className="img-32 ph" />}
        <div className="b">
          {cat && <span className="kicker">{cat.name}</span>}
          <h3>{strip(p.title.rendered, 140)}</h3>
          <Meta p={p} />
        </div>
      </Link>
    </article>
  );
}

export function Headline({ p }: { p: Post }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className="hl">
      <Link href={postHref(p)}>
        <div>
          {cat && <span className="kicker">{cat.name}</span>}
          <h3>{strip(p.title.rendered, 120)}</h3>
        </div>
        {f && <Cover f={f} alt="" sizes="96px" />}
      </Link>
    </article>
  );
}

export function RankedItem({ p }: { p: Post }) {
  const f = featured(p);
  return (
    <li>
      <Link href={postHref(p)} className="ranked">
        <span className="ranked-t">{strip(p.title.rendered, 110)}</span>
        {f && <Cover f={f} alt="" sizes="72px" />}
      </Link>
    </li>
  );
}
