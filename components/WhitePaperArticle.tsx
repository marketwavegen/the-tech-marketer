// HANDOFF (2026-12-02): White-paper article in the 2026 design (workstream A). Real article text comes from the
// Elementor content (lib/whitepaper.ts); the lead form is components/WhitePaperForm.tsx (workstream B). One DOM node for
// the form: a grid puts it in a sticky right column on desktop and between the introduction and the rest on phones.
import Link from "next/link";
import Cover from "@/components/Cover";
import ShareRow from "@/components/ShareRow";
import SponsoredTag from "@/components/SponsoredTag";
import WhitePaperCard from "@/components/WhitePaperCard";
import WhitePaperForm from "@/components/WhitePaperForm";
import { SITE, featured, readingTime, splitSponsor, stamp, summary, type Post } from "@/lib/wp";
import { getMoreWhitePapers, parseWhitePaper } from "@/lib/whitepaper";
import { downloadLink, parseForm } from "@/lib/whitepaperForm";
import "@/app/styles/whitepaper-article.css";

const Chevron = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

// Index (exclusive) where the introduction ends: after the first divider, else after the third paragraph.
function introEnd(blocks: string[]) {
  const hr = blocks.findIndex((b, i) => b === "<hr>" && i >= 1 && i <= 8);
  if (hr >= 0) return hr + 1;
  let paras = 0;
  for (let i = 0; i < blocks.length; i++) if (blocks[i].startsWith("<p>") && ++paras === 3) return i + 1;
  return blocks.length;
}

export default async function WhitePaperArticle({ post }: { post: Post }) {
  const slug = post.slug;
  const url = `${SITE}/${slug}/`;
  const { title, sponsor } = splitSponsor(post.title.rendered);
  const f = featured(post);
  const body = parseWhitePaper(post.content.rendered);
  const dek = summary(post.excerpt.rendered.replace(/^\s*<p>\s*Introduction\s*/i, "<p>"), 260);
  const more = await getMoreWhitePapers(post.id, 3);
  const getIt = parseForm(post.content.rendered) !== null || downloadLink(post.content.rendered) !== null; // form or download button
  const cut = body.ok ? introEnd(body.blocks) : 0;
  const mins = body.ok ? readingTime(body.blocks.join(" ")) : null;
  const iso = post.date_gmt ? post.date_gmt + "Z" : post.date;
  const org = { "@type": "Organization", name: "The Tech Marketer", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/wp-content/uploads/2025/12/TTM-MainLogo.png` } };
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "Article",
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: title,
      description: dek || undefined,
      image: f ? [f.src] : undefined,
      datePublished: iso,
      dateModified: post.modified_gmt ? post.modified_gmt + "Z" : post.modified,
      author: org,
      publisher: org,
      ...(sponsor ? { sponsor: { "@type": "Organization", name: sponsor } } : {}),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "White papers", item: `${SITE}/category/white-paper/` },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    },
  ];
  const toc = body.items.length > 2 ? (
    <ul className="toc-list">{body.items.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul>
  ) : null;
  const prose = (blocks: string[]) => <div className="prose wpa-prose" dangerouslySetInnerHTML={{ __html: blocks.join("\n") }} />;

  return (
    <div className="wrap">
      <div className="wpa-grid">
        <div className="wpa-a">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/category/white-paper/">White papers</Link>
          </nav>
          <SponsoredTag sponsor={sponsor} />
          <h1 className="wpa-title">{title}</h1>
          {dek && <p className="dek">{dek}</p>}
          <div className="byline">
            <div className="who">
              <span>Published <time dateTime={iso}>{stamp(post.date)}</time></span>
              {mins && <><span aria-hidden="true">·</span><span>{mins} min read</span></>}
            </div>
            <ShareRow url={url} title={title} />
          </div>
          {f && (
            <figure className="hero">
              <Cover f={f} className="img-32" sizes="(max-width:960px) 100vw, 680px" priority />
            </figure>
          )}
          {toc && (
            <details className="toc-m">
              <summary>In this white paper <Chevron /></summary>
              {toc}
            </details>
          )}
          {body.ok && prose(body.blocks.slice(0, cut))}
        </div>

        <aside className="wpa-panel" id="get-white-paper" aria-labelledby={getIt ? "wpa-form-h" : undefined} aria-label={getIt ? undefined : "In this white paper"}>
          {getIt && <h2 id="wpa-form-h" className="wpa-panel-h">Get the white paper</h2>}
          {getIt && sponsor && <p className="wpa-panel-by">Provided by {sponsor}</p>}
          {getIt && <WhitePaperForm post={post} />}
          {toc && (
            <nav className="wpa-toc" aria-label="In this white paper">
              <h2 className="sec-title">In this white paper</h2>
              {toc}
            </nav>
          )}
        </aside>

        <div className="wpa-b">
          {body.ok ? prose(body.blocks.slice(cut)) : (
            <p className="wpa-orig">
              This white paper is shown in full on the original page. <a href={`/${slug}/?wp=1`}>Read on the original page</a>
            </p>
          )}
        </div>
      </div>

      {more.length > 0 && (
        <section className="wpa-more" aria-labelledby="wpa-more-h">
          <h2 id="wpa-more-h" className="sec-title">More white papers <Link href="/category/white-paper/">View all white papers →</Link></h2>
          <div className="wp-grid">{more.map((p) => <WhitePaperCard key={p.id} p={p} />)}</div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
