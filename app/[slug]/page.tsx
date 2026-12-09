// HANDOFF (2026-12-01): Article route. Breadcrumb, kicker, headline, dek, byline (named authors only) with full IST time and "Updated", share row (X, LinkedIn, Facebook, WhatsApp, Reddit, Flipboard, email), 3:2 hero with WordPress caption, contents, body, tags row, author box, newsletter, related.
// HANDOFF: SEO: NewsArticle + BreadcrumbList JSON-LD, og article times/section/tags, absolute canonical (SITE). LEFT: Key takeaways box (no WordPress field), read titles/descriptions from Rank Math, named authors.
import InfoPage from "@/components/InfoPage";
import { notFound, redirect } from "next/navigation";
import Cover from "@/components/Cover";
import Link from "next/link";
import type { Metadata } from "next";
import { getLatestPosts, getPostBySlug, getPageBySlug, strip, summary, featured, readingTime, primaryCategory, isWhitePaper, withToc, WP, SITE, authorName, stamp, wasUpdated, photoCaption, postTags } from "@/lib/wp";
import { GridCard, SmallItem, BlockHead } from "@/components/classic/Cards";
import HostingerAd from "@/components/classic/HostingerAd";
import RssBox from "@/components/classic/RssBox";
import { FEEDS } from "@/lib/rss";
import ShareRow from "@/components/ShareRow";
import { getRankMathHead, rankMathMetadata } from "@/lib/rankmath";
import { landings } from "@/lib/landings";
import LandingPage from "@/components/Landing";
import Newsletter from "@/components/Newsletter";
import AdSlot from "@/components/AdSlot";
import AuthorBox from "@/components/AuthorBox";
import BackToTop from "@/components/BackToTop";
import InlineRelated from "@/components/InlineRelated";
import WhitePaperArticle from "@/components/WhitePaperArticle";
import "@/app/styles/article.css";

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
  const base: Metadata = {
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

  // Rank Math (read from the live page head) wins for title, description, canonical, Open Graph and Twitter, so
  // search results keep today's titles. Our own article dates, section and tags stay. Falls back to `base` when the
  // live head cannot be read.
  const rm = rankMathMetadata(await getRankMathHead(`/${slug}/`));
  const defined = <T extends object>(o: T | null | undefined): Partial<T> =>
    Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined && v !== null)) as Partial<T>;
  const rmTitle = (rm.title as { absolute?: string } | undefined)?.absolute?.replace(/^[\s:;,\-–—]+/, "").trim(); // live Rank Math titles can start with ": "
  const merged: Metadata = {
    ...base,
    ...(rmTitle ? { title: { absolute: rmTitle } } : {}),
    ...defined({ description: rm.description }),
    ...(rm.alternates?.canonical ? { alternates: rm.alternates } : {}),
    openGraph: { ...base.openGraph, ...defined(rm.openGraph) } as Metadata["openGraph"],
    twitter: { ...base.twitter, ...defined(rm.twitter) } as Metadata["twitter"],
  };
  // Never override the site-wide robots on a staging copy (NOINDEX=1 keeps everything out of search engines).
  if (process.env.NOINDEX !== "1" && rm.robots && typeof rm.robots === "object") {
    merged.robots = { ...rm.robots, googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } };
  }
  return merged;
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

// Splits body HTML at TOP-LEVEL paragraph boundaries only (depth 0), so nothing is ever cut inside a
// blockquote, list, table, figure or div. Returns the html cut after the Nth and Mth top-level <p>, or null
// when there are fewer than `min` top-level paragraphs (then nothing is injected).
function splitBody(html: string, cuts: number[], min = 8): string[] | null {
  const re = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*?(\/?)>/g;
  let depth = 0, paras = 0, start = -1, m: RegExpExecArray | null;
  const ends: number[] = []; // string index after the closing tag of each top-level <p>
  while ((m = re.exec(html))) {
    if (m[3] === undefined) continue; // comment, script, style
    const name = m[3].toLowerCase(), closing = m[2] === "/", selfClose = m[4] === "/" || VOID.has(name);
    if (closing) { depth = Math.max(0, depth - 1); if (depth === 0 && name === "p" && start >= 0) { paras++; ends.push(m.index + m[0].length); start = -1; } continue; }
    if (depth === 0 && name === "p") start = m.index;
    if (!selfClose) depth++;
  }
  if (depth !== 0 || paras < min || cuts.some((c) => c > paras)) return null; // unbalanced HTML: do not risk it
  const parts: string[] = [];
  let prev = 0;
  for (const c of cuts) { parts.push(html.slice(prev, ends[c - 1])); prev = ends[c - 1]; }
  parts.push(html.slice(prev));
  return parts;
}

// HOUSE WORDING, FOR OWNER REVIEW (legal/commercial): the affiliate line shown above the body.
const AFFILIATE_NOTE = "This article contains affiliate links. We may earn a commission at no extra cost to you.";
const AFF_HOST = /(^|\.)(amzn\.to|amzn\.com|a\.co|shareasale\.com|shareasale-analytics\.com|awin1\.com|zenaps\.com|impact\.com|sjv\.io|pxf\.io|ojrq\.net|linksynergy\.com|click\.linksynergy\.com|anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com|commissionjunction\.com|cj\.com|partnerize\.com|prf\.hn|skimresources\.com|redirectingat\.com|go\.skimresources\.com|bit\.ly\/aff|rakuten\.com|click\.linksynergy\.com|avantlink\.com|clk\.tradedoubler\.com|tradedoubler\.com|ebay\.us|rover\.ebay\.com|bestbuy\.7eer\.net|7eer\.net|howl\.link|geni\.us|go\.redirectingat\.com)$/i;
function hasAffiliateLinks(html: string): boolean {
  for (const m of html.matchAll(/<a\b[^>]*>/gi)) {
    const tag = m[0];
    if (/\brel\s*=\s*["'][^"']*\bsponsored\b/i.test(tag)) return true;
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]?.replace(/&amp;|&#038;/g, "&");
    if (!href) continue;
    let u: URL;
    try { u = new URL(href, SITE); } catch { continue; }
    const host = u.hostname.replace(/^www\./, "");
    if (AFF_HOST.test(host)) return true;
    if (/(^|\.)amazon\.[a-z.]{2,6}$/i.test(host) && (u.searchParams.has("tag") || /\/(dp|gp)\//.test(u.pathname))) return true;
    if (u.searchParams.has("aff_id") || u.searchParams.has("affiliate_id") || u.searchParams.has("affid") || u.searchParams.has("irclickid") || u.searchParams.has("awinaffid")) return true;
  }
  return false;
}

const CODED_PAGES = new Set((process.env.CODED_PAGES ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
const Chevron = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

export default async function Entry({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  if (landings[slug]) return <div className="wrap"><LandingPage l={landings[slug]} /></div>;

  // proxy.ts normally sends WordPress pages and white papers to WordPress before this renders.
  // These are the safety net if it could not (e.g. WordPress was briefly unreachable): never draw
  // Elementor/MetForm pages here, they only work with WordPress's own scripts.
  const post = await getPostBySlug(slug);
  if (!post) {
    const pg = await getPageBySlug(slug);
    if (pg && CODED_PAGES.has(slug.toLowerCase())) return <InfoPage page={pg} />; // proxy.ts only lets listed pages through
    if (pg) redirect(`${WP}/${slug}/`);
    notFound();
  }
  if (isWhitePaper(post)) return <WhitePaperArticle post={post} />; // new 2026 white-paper page (proxy.ts only lets it through with WHITEPAPERS_IN_APP=1)
  const entry = post;

  const f = post ? featured(post) : null;
  const cat = post ? primaryCategory(post) : undefined;
  const named = authorName(post);
  const authorLabel = named ?? "The Tech Marketer";
  const caption = photoCaption(post);
  const tags = postTags(post);
  const [relatedRaw, latestRaw] = post ? await Promise.all([getLatestPosts(10, post.categories[0]), getLatestPosts(16)]) : [[], []];
  const sameCat = relatedRaw.filter((p) => p.id !== post?.id && !isWhitePaper(p));
  const related = sameCat.slice(0, 3);
  // One story of the same category for the in-body "Read next": prefer one not already in the bottom list.
  const inlinePick = sameCat[3] ?? sameCat[0] ?? null;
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
  const parts = splitBody(html, [3, 6]);
  const affiliate = hasAffiliateLinks(html);
  const tocList = <ul className="toc-list">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul>;

  return (
    <div className="wrap">
      {/* Owner 2026-12-09: layout from the study of the old single-post page: full-width title block (category, big
          headline, author + date left, share right), then story column + sidebar with the Latest News feed and the
          Hostinger ad. Kept from the new build: breadcrumbs, reading time, table of contents, related stories, schema. */}
      <header className="c-single-head">
        {post && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            {cat ? <Link href={`/category/${cat.slug}/`}>{cat.name}</Link> : <span>Article</span>}
          </nav>
        )}
        {cat && <Link href={`/category/${cat.slug}/`} className="c-cat">{cat.name}</Link>}
        <h1>{strip(entry.title.rendered, 300)}</h1>
        {post && (
          <div className="c-single-meta">
            <div className="c-author">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.png" alt="" width={42} height={42} />
              <div>
                <strong>{authorLabel}</strong>
                <span>Published <time dateTime={post.date_gmt ? post.date_gmt + "Z" : post.date}>{stamp(post.date)}</time></span>
                {wasUpdated(post) && <span> · Updated <time dateTime={post.modified_gmt + "Z"}>{stamp(post.modified)}</time></span>}
                <span> · {readingTime(post.content.rendered)} min read</span>
              </div>
            </div>
            <ShareRow url={url} title={title} />
          </div>
        )}
      </header>

      <div className="c-single">
        <article className="article">
          {showDek && <p className="dek">{dek}</p>}
          {f && (
            <figure className="hero">
              <Cover f={f} className="img-32" sizes="(max-width:1000px) 100vw, 860px" priority />
              {caption && <figcaption>{caption}</figcaption>}
            </figure>
          )}
          {toc.length > 2 && (
            <details className="toc-m toc-open">
              <summary>In this article <Chevron /></summary>
              {tocList}
            </details>
          )}
          {affiliate && <p className="aff-note">{AFFILIATE_NOTE}</p>}
          {parts ? (
            <>
              <div className="prose" dangerouslySetInnerHTML={{ __html: parts[0] }} />
              <AdSlot slot="in-content" />
              <div className="prose" dangerouslySetInnerHTML={{ __html: parts[1] }} />
              {inlinePick && <InlineRelated p={inlinePick} />}
              <div className="prose" dangerouslySetInnerHTML={{ __html: parts[2] }} />
            </>
          ) : (
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          )}
          <AdSlot slot="after-body" />
          {tags.length > 0 && (
            <nav className="tags" aria-label="Tags">
              <strong>Tags:</strong>
              {/* Tag archives stay on WordPress (proxy.ts passes /tag/ through). */}
              {tags.map((t) => <a key={t.id} href={`/tag/${t.slug}/`}>{t.name}</a>)}
            </nav>
          )}
          {post && <AuthorBox name={named} />}
          {related.length > 0 && (
            <section className="c-related" aria-labelledby="rel-h">
              <BlockHead title="You Might Also Like" />
              <div className="c-g c-g3">{related.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:700px) 100vw, 280px" />)}</div>
            </section>
          )}
          {post && <Newsletter />}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        </article>

        {post && (
          <aside className="c-side" aria-label="Sidebar">
            <RssBox url={FEEDS.verge} max={5} />
            <div className="c-sticky">
              <HostingerAd variant="box" />
              {mostRead.length > 0 && (
                <section style={{ marginTop: 28 }} aria-labelledby="side-latest-h">
                  <h2 id="side-latest-h" className="c-widget-h">Latest Stories</h2>
                  {mostRead.slice(0, 4).map((p) => <SmallItem key={p.id} p={p} />)}
                </section>
              )}
            </div>
          </aside>
        )}
      </div>
      <BackToTop />
    </div>
  );
}
