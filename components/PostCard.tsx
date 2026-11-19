import Link from "next/link";
import Image from "next/image";
import { Post, featured, strip, timeAgo, primaryCategory, postHref } from "@/lib/wp";

export default function PostCard({ p, priority = false, size = "md" }: { p: Post; priority?: boolean; size?: "lg" | "md" }) {
  const f = featured(p);
  const cat = primaryCategory(p);
  return (
    <article className={`card ${size}`}>
      <Link href={postHref(p)}>
        {f ? <Image src={f.src} alt={f.alt} width={size === "lg" ? 1200 : 640} height={size === "lg" ? 675 : 360} sizes={size === "lg" ? "(max-width:900px) 100vw, 720px" : "(max-width:700px) 100vw, 360px"} priority={priority} /> : <div className="ph" />}
        <div className="b">
          {cat && <span className="kicker">{cat.name}</span>}
          <h2>{strip(p.title.rendered, 140)}</h2>
          {size === "lg" && <p className="dek">{strip(p.excerpt.rendered, 180)}</p>}
          <span className="meta">{timeAgo(p.date)}</span>
        </div>
      </Link>
    </article>
  );
}
