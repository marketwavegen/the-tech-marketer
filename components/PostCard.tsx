// HANDOFF (2026-11-19): Story pieces for the 2026 design. LeadStory = big lead; PostCard = grid card; Headline = compact row with small thumbnail. All covers 3:2, square corners.
import Link from "next/link";
import Image from "next/image";
import { Post, featured, strip, summary, timeAgo, primaryCategory, postHref } from "@/lib/wp";

export function LeadStory({ p }: { p: Post }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className="lead">
      <Link href={postHref(p)}>
        {f ? <Image className="img-32" src={f.src} alt={f.alt} width={1230} height={820} sizes="(max-width:960px) 100vw, 860px" priority /> : <div className="img-32 ph" />}
        <div className="b">
          {cat && <span className="kicker">{cat.name}</span>}
          <h2>{strip(p.title.rendered, 160)}</h2>
          <p className="dek">{summary(p.excerpt.rendered, 200)}</p>
          <span className="meta">{timeAgo(p.date)}</span>
        </div>
      </Link>
    </article>
  );
}

export default function PostCard({ p }: { p: Post }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className="card">
      <Link href={postHref(p)}>
        {f ? <Image className="img-32" src={f.src} alt={f.alt} width={615} height={410} sizes="(max-width:700px) 100vw, 300px" /> : <div className="img-32 ph" />}
        <div className="b">
          {cat && <span className="kicker">{cat.name}</span>}
          <h3>{strip(p.title.rendered, 140)}</h3>
          <span className="meta">{timeAgo(p.date)}</span>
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
        {f && <Image src={f.src} alt="" width={240} height={160} sizes="96px" />}
      </Link>
    </article>
  );
}
