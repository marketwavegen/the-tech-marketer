import Link from "next/link";
import Image from "next/image";
import { Post, featured, strip, timeAgo, primaryCategory, postHref } from "@/lib/wp";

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
        {f && <Image className="row-thumb" src={f.src} alt="" width={240} height={160} sizes="(max-width:700px) 104px, 160px" />}
      </Link>
    </article>
  );
}
