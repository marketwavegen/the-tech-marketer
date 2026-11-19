// HANDOFF (2026-11-19): Single entry route (demo landing -> news post -> WP page), 2026 article design: breadcrumb, kicker, serif headline, dek, byline + share, 3:2 hero, contents (rail on desktop, fold-out on phone), body, author box, newsletter, related.
// HANDOFF: White-paper posts redirect to WordPress (MetForm form). LEFT: Key takeaways box (no field in WordPress yet), named authors (REST gives "thetechmarketer"), JSON-LD from Rank Math, real 308/rewrite in the routing layer.
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getLatestPosts, getPostBySlug, getPageBySlug, strip, summary, featured, readingTime, primaryCategory, isWhitePaper, withToc, postHref, timeAgo, WP } from "@/lib/wp";
import { landings } from "@/lib/landings";
import LandingPage from "@/components/Landing";
import PostRow from "@/components/PostRow";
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

const Chevron = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

export default async function Entry({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  if (landings[slug]) return <div className="wrap"><LandingPage l={landings[slug]} /></div>;

  // proxy.ts normally sends WordPress pages and white papers to WordPress before this renders.
  // These are the safety net if it could not (e.g. WordPress was briefly unreachable): never draw
  // Elementor/MetForm pages here, they only work with WordPress's own scripts.
  const post = await getPostBySlug(slug);
  if (!post) {
    if (await getPageBySlug(slug)) redirect(`${WP}/${slug}/`);
    notFound();
  }
  if (isWhitePaper(post)) redirect(`${WP}/${slug}/`);
  const entry = post;

  const f = post ? featured(post) : null;
  const cat = post ? primaryCategory(post) : undefined;
  const author = post?._embedded?.author?.[0]?.name;
  const authorLabel = !author || author === "thetechmarketer" ? "The Tech Marketer" : author;
  const [relatedRaw, latestRaw] = post ? await Promise.all([getLatestPosts(6, post.categories[0]), getLatestPosts(16)]) : [[], []];
  const related = relatedRaw.filter((p) => p.id !== post?.id).slice(0, 3);
  const mostRead = latestRaw.filter((p) => p.id !== post?.id && !isWhitePaper(p)).slice(0, 5);
  const url = `http://localhost:3000/${slug}/`;
  const title = strip(entry.title.rendered, 110);
  const { html, items: toc } = withToc(entry.content.rendered);
  const jsonLd = post && {
    "@context": "https://schema.org", "@type": "Article",
    headline: title, datePublished: post.date, dateModified: post.modified,
    image: f?.src, author: { "@type": "Organization", name: authorLabel },
  };
  // WordPress builds the excerpt from the first paragraph when none is written; skip the dek then, or it repeats the opening.
  const dek = post ? summary(post.excerpt.rendered, 220) : "";
  const showDek = !!dek && !strip(post!.content.rendered, 400).startsWith(dek.slice(0, 60).replace(/…$/, ""));
  const tocList = <ul className="toc-list">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul>;

  return (
    <div className="wrap">
      <div className="art-wrap">
        <article className="article">
          {post && (
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link href="/">Home</Link><span aria-hidden="true">/</span>
              {cat ? <Link href={`/category/${cat.slug}/`}>{cat.name}</Link> : <span>Article</span>}
            </nav>
          )}
          {cat && <Link href={`/category/${cat.slug}/`} className="kicker">{cat.name}</Link>}
          <h1>{strip(entry.title.rendered, 300)}</h1>
          {showDek && <p className="dek">{dek}</p>}
          {post && (
            <div className="byline">
              <div className="who">
                <span>By <strong>{authorLabel}</strong></span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.date}>{timeAgo(post.date)}</time>
                <span aria-hidden="true">·</span>
                <span>{readingTime(post.content.rendered)} min read</span>
              </div>
              <div className="share" aria-label="Share this article">
                <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on X">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.2 2H21l-6.5 7.4L22 22h-6l-4.7-6.1L5.8 22H3l7-8L2 2h6.1l4.2 5.6L18.2 2Zm-1 18h1.6L7 4H5.3l11.9 16Z" /></svg>
                </a>
                <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5Z" /></svg>
                </a>
                <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`} aria-label="Share by email">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" /><path d="m3 7 9 6 9-6" /></svg>
                </a>
              </div>
            </div>
          )}
          {f && (
            <figure className="hero">
              <Image className="img-32" src={f.src} alt={f.alt} width={1230} height={820} priority sizes="(max-width:760px) 100vw, 680px" />
            </figure>
          )}
          {toc.length > 2 && (
            <details className="toc-m">
              <summary>In this article <Chevron /></summary>
              {tocList}
            </details>
          )}
          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          {post && (
            <div className="author">
              <div className="av" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-5 8-5s6.5 1 8 5" /></svg></div>
              <div><strong>{authorLabel}</strong><span className="meta">Bridging worlds. Your ally in digital excellence.</span></div>
            </div>
          )}
          {post && <Newsletter />}
          {related.length > 0 && (
            <section className="related" aria-labelledby="rel-h">
              <h2 id="rel-h" className="sec-title">Related stories</h2>
              {related.map((p) => <PostRow key={p.id} p={p} />)}
            </section>
          )}
          {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
        </article>

        {post && (
          <aside className="art-rail" aria-label="Article tools">
            <div className="sticky">
              {toc.length > 2 && (
                <nav aria-labelledby="toc-h" className="rail-block">
                  <h2 id="toc-h" className="sec-title">In this article</h2>
                  <div style={{ marginTop: 10 }}>{tocList}</div>
                </nav>
              )}
              <section className="rail-block" aria-labelledby="amr-h">
                <h2 id="amr-h" className="sec-title">Most Read</h2>
                <p className="note">Sample order — ranking will come from site analytics</p>
                <ol className="most">{mostRead.map((p) => <li key={p.id}><Link href={postHref(p)}>{strip(p.title.rendered, 110)}</Link></li>)}</ol>
              </section>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
