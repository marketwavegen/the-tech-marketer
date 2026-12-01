// HANDOFF (2026-12-01): Article route. Breadcrumb, kicker, headline, dek, byline (named authors only) with full IST time and "Updated", share row (X, LinkedIn, Facebook, WhatsApp, Reddit, Flipboard, email), 3:2 hero with WordPress caption, contents, body, tags row, author box, newsletter, related.
// HANDOFF: SEO: NewsArticle + BreadcrumbList JSON-LD, og article times/section/tags, absolute canonical (SITE). LEFT: Key takeaways box (no WordPress field), read titles/descriptions from Rank Math, named authors.
import { notFound, redirect } from "next/navigation";
import Cover from "@/components/Cover";
import Link from "next/link";
import type { Metadata } from "next";
import { getLatestPosts, getPostBySlug, getPageBySlug, strip, summary, featured, readingTime, primaryCategory, isWhitePaper, withToc, WP, SITE, authorName, stamp, wasUpdated, photoCaption, postTags } from "@/lib/wp";
import { RankedItem } from "@/components/PostCard";
import ShareRow from "@/components/ShareRow";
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
  const post = p as Parameters<typeof primaryCategory>[0];
  const cat = primaryCategory(post);
  const title = strip(p.title.rendered, 70);
  const description = summary(p.excerpt.rendered, 160);
  return {
    title,
    description,
    alternates: { canonical: `${SITE}/${slug}/` },
    openGraph: {
      type: "article", url: `${SITE}/${slug}/`, siteName: "The Tech Marketer", title, description,
      images: f ? [{ url: f.src, width: f.w, height: f.h, alt: f.alt }] : [],
      publishedTime: post.date_gmt ? post.date_gmt + "Z" : undefined,
      modifiedTime: post.modified_gmt ? post.modified_gmt + "Z" : undefined,
      section: cat?.name,
      tags: postTags(post).map((t) => t.name),
      authors: [authorName(post) ?? "The Tech Marketer"],
    },
    twitter: { card: "summary_large_image", title, description, images: f ? [f.src] : [] },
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
  const named = authorName(post);
  const authorLabel = named ?? "The Tech Marketer";
  const caption = photoCaption(post);
  const tags = postTags(post);
  const [relatedRaw, latestRaw] = post ? await Promise.all([getLatestPosts(6, post.categories[0]), getLatestPosts(16)]) : [[], []];
  const related = relatedRaw.filter((p) => p.id !== post?.id).slice(0, 3);
  const mostRead = latestRaw.filter((p) => p.id !== post?.id && !isWhitePaper(p)).slice(0, 5);
  const url = `${SITE}/${slug}/`;
  const title = strip(entry.title.rendered, 110);
  const { html, items: toc } = withToc(entry.content.rendered);
  const org = { "@type": "Organization", name: "The Tech Marketer", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/wp-content/uploads/2025/12/TTM-MainLogo.png` } };
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "NewsArticle",
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: title,
      description: summary(post.excerpt.rendered, 160),
      image: f ? [f.src] : undefined,
      datePublished: post.date_gmt ? post.date_gmt + "Z" : post.date,
      dateModified: post.modified_gmt ? post.modified_gmt + "Z" : post.modified,
      author: named ? { "@type": "Person", name: named } : org,
      publisher: org,
      articleSection: cat?.name,
      keywords: tags.map((t) => t.name).join(", ") || undefined,
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        ...(cat ? [{ "@type": "ListItem", position: 2, name: cat.name, item: `${SITE}/category/${cat.slug}/` }] : []),
        { "@type": "ListItem", position: cat ? 3 : 2, name: title, item: url },
      ],
    },
  ];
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
              <div>
                <div className="who">
                  <span>By <strong>{authorLabel}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>{readingTime(post.content.rendered)} min read</span>
                </div>
                <div className="stamp">
                  <span>Published <time dateTime={post.date_gmt ? post.date_gmt + "Z" : post.date}>{stamp(post.date)}</time></span>
                  {wasUpdated(post) && <span>Updated <time dateTime={post.modified_gmt + "Z"}>{stamp(post.modified)}</time></span>}
                </div>
              </div>
              <ShareRow url={url} title={title} />
            </div>
          )}
          {f && (
            <figure className="hero">
              <Cover f={f} className="img-32" sizes="(max-width:760px) 100vw, 680px" priority />
              {caption && <figcaption>{caption}</figcaption>}
            </figure>
          )}
          {toc.length > 2 && (
            <details className="toc-m">
              <summary>In this article <Chevron /></summary>
              {tocList}
            </details>
          )}
          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          {tags.length > 0 && (
            <nav className="tags" aria-label="Tags">
              <strong>Tags:</strong>
              {/* Tag archives stay on WordPress (proxy.ts passes /tag/ through). */}
              {tags.map((t) => <a key={t.id} href={`/tag/${t.slug}/`}>{t.name}</a>)}
            </nav>
          )}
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
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
                <ol className="most">{mostRead.map((p) => <RankedItem key={p.id} p={p} />)}</ol>
              </section>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
