import Link from "next/link";
import Cover from "./Cover";
import { Post, featured, strip, timeAgo, primaryCategory, postHref } from "@/lib/wp";

// Story row: text left, 3:2 thumbnail right (104px phone, 160px from 700px).
export default function PostRow({ p }: { p: Post }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className="row-item">
      <Link href={postHref(p)} className="row-link">
        <div className="row-text">
          {cat && <span className="kicker">{cat.name}</span>}
          <h3>{strip(p.title.rendered, 140)}</h3>
          <span className="meta">{timeAgo(p.date)}</span>
        </div>
        {f ? <Cover f={f} className="row-thumb" alt="" sizes="(max-width:700px) 104px, 160px" /> : <div className="row-thumb ph" />}
      </Link>
    </article>
  );
}
