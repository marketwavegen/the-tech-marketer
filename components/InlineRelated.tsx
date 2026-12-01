// "Read next" block placed inside the article body: ONE related story, chosen by the page.
import Link from "next/link";
import Cover from "./Cover";
import { Post, featured, strip, postHref } from "@/lib/wp";
import "@/app/styles/article.css";

export default function InlineRelated({ p }: { p: Post }) {
  const f = featured(p);
  return (
    <aside className="inline-related" aria-label="Read next">
      <Link href={postHref(p)}>
        {f ? <Cover f={f} className="ir-thumb" alt="" sizes="96px" /> : <div className="ir-thumb ph" />}
        <span className="ir-text">
          <span className="ir-label">Read next</span>
          <span className="ir-title">{strip(p.title.rendered, 140)}</span>
        </span>
      </Link>
    </aside>
  );
}
