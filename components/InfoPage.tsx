// HANDOFF (2026-12-03): Policy and about pages in the 2026 design. Text comes from the WordPress page (Elementor markup)
// through the same parser as white papers; forms and widgets it cannot draw are skipped. Only pages listed in
// CODED_PAGES (proxy.ts, env CODED_PAGES) come here; everything else stays on WordPress.
import Link from "next/link";
import { SITE, type Post } from "@/lib/wp";
import { parseWhitePaper } from "@/lib/whitepaper";
import "@/app/styles/whitepaper-article.css";
import "@/app/styles/infopage.css";

export default function InfoPage({ page }: { page: Post }) {
  const body = parseWhitePaper(page.content.rendered);
  const title = page.title.rendered.replace(/<[^>]+>/g, "");
  // A heading block that repeats the page title is dropped (the page already has an h1).
  const blocks = body.blocks.filter((b, i) => !(i < 2 && /^<h[23][^>]*>/.test(b) && b.replace(/<[^>]+>/g, "").trim().toLowerCase() === title.trim().toLowerCase()));
  const url = `${SITE}/${page.slug}/`;
  const jsonLd = { "@context": "https://schema.org", "@type": "WebPage", name: title, url, dateModified: page.modified };
  return (
    <div className="wrap info-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>{title}</span></nav>
      <h1 className="info-title">{title}</h1>
      <div className="prose info-prose" dangerouslySetInnerHTML={{ __html: blocks.join("\n") }} />
      {page.slug === "about-us" && <p className="info-cta"><Link href="/contact-us/">Talk to us about advertising, partnerships or press</Link></p>}
    </div>
  );
}
