import Link from "next/link";
import Image from "next/image";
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
        {f ? <Image className="row-thumb" src={f.src} alt="" width={320} height={213} sizes="(max-width:700px) 104px, 160px" /> : <div className="row-thumb ph" />}
      </Link>
    </article>
  );
}
