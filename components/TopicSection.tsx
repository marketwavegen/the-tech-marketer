import Link from "next/link";
import Cover from "./Cover";
import PostCard, { Meta } from "./PostCard";
import { featured, strip, primaryCategory, postHref, type Post } from "@/lib/wp";
import type { Topic } from "@/lib/topics";
import "@/app/styles/home.css";

// One homepage row: big story left, 2x2 compact cards right. The page passes already de-duplicated posts.
export default function TopicSection({ topic, posts }: { topic: Topic; posts: Post[] }) {
  const [big, ...rest] = posts;
  if (!big) return null;
  const f = featured(big);
  const cat = primaryCategory(big);
  const id = `topic-${topic.key}`;
  return (
    <section className="topic" aria-labelledby={id}>
      <h2 id={id} className="sec-title">{topic.label} <Link href={`/category/${topic.slug}/`}>View all</Link></h2>
      <div className="topic-body">
        <article className="topic-big">
          <Link href={postHref(big)}>
            {f ? <Cover f={f} className="img-32" sizes="(max-width:700px) 100vw, 340px" /> : <div className="img-32 ph" />}
            <div className="b">
              {cat && <span className="kicker">{cat.name}</span>}
              <h3>{strip(big.title.rendered, 140)}</h3>
              <Meta p={big} />
            </div>
          </Link>
        </article>
        <div className="topic-grid">
          {rest.slice(0, 4).map((p) => <PostCard key={p.id} p={p} compact />)}
        </div>
      </div>
    </section>
  );
}
