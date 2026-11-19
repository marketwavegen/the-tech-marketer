// HANDOFF (2026-11-19): Single entry route: demo landing -> news post -> WP page. White-paper posts redirect to WordPress because their MetForm form needs WordPress scripts. LEFT: key takeaways, FAQ, TOC, author box, related posts polish, JSON-LD from Rank Math, real 308/rewrite pass-through in the routing layer (the redirect() here only simulates it).
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getLatestPosts, getPostBySlug, getPageBySlug, strip, featured, readingTime, primaryCategory, isWhitePaper, WP } from "@/lib/wp";
import { landings } from "@/lib/landings";
import LandingPage from "@/components/Landing";
import PostCard from "@/components/PostCard";
import Newsletter from "@/components/Newsletter";

export async function generateStaticParams() {
  const posts = await getLatestPosts(20);
  return [...posts.map((p) => ({ slug: p.slug })), ...Object.keys(landings).map((slug) => ({ slug }))];
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (landings[slug]) return { title: landings[slug].title };
  const p = (await getPostBySlug(slug)) ?? (await getPageBySlug(slug));
  if (!p) return {};
  const f = featured(p as never);
  return {
    title: strip(p.title.rendered, 70),
    description: strip(p.excerpt.rendered),
    alternates: { canonical: `/${slug}/` },
    openGraph: { type: "article", title: strip(p.title.rendered, 70), images: f ? [f.src] : [] },
  };
}

export default async function Entry({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  if (landings[slug]) return <LandingPage l={landings[slug]} />;

  const post = await getPostBySlug(slug);
  const entry = post ?? (await getPageBySlug(slug));
  if (!entry) notFound();

  // White papers have a MetForm lead form: let WordPress serve them (what the routing layer does in production).
  if (post && isWhitePaper(post)) redirect(`${WP}/${slug}/`);

  const f = post ? featured(post) : null;
  const cat = post ? primaryCategory(post) : undefined;
  const author = post?._embedded?.author?.[0]?.name;
  const related = post ? (await getLatestPosts(5, post.categories[0])).filter((p) => p.id !== post.id).slice(0, 3) : [];
  const url = `http://localhost:3000/${slug}/`;
  const title = strip(entry.title.rendered, 110);
  const jsonLd = post && {
    "@context": "https://schema.org", "@type": "Article",
    headline: title, datePublished: post.date, dateModified: post.modified,
    image: f?.src, author: { "@type": "Person", name: author ?? "The Tech Marketer" },
  };

  return (
    <>
      <article className="article">
        {cat && <Link href={`/category/${cat.slug}/`} className="kicker">{cat.name}</Link>}
        <h1 dangerouslySetInnerHTML={{ __html: entry.title.rendered }} />
        {post && (
          <div className="byline">
            {author && <span>By <strong>{author}</strong></span>}
            <span>{new Date(post.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
            <span>{readingTime(post.content.rendered)} min read</span>
          </div>
        )}
        {f && <Image className="hero-img" src={f.src} alt={f.alt} width={f.w} height={f.h} priority sizes="(max-width:760px) 100vw, 720px" />}
        <div className="prose" dangerouslySetInnerHTML={{ __html: entry.content.rendered }} />
        {post && (
          <div className="share" aria-label="Share this article">
            <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer">Share on X</a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}>Email</a>
          </div>
        )}
        {post && <Newsletter />}
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      </article>
      {related.length > 0 && (
        <section className="related">
          <h2 className="sec-title">More in {cat?.name ?? "this topic"}</h2>
          <div className="card-grid" style={{ marginTop: 16 }}>{related.map((p) => <PostCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </>
  );
}
