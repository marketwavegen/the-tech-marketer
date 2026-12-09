// HANDOFF (2026-12-09): Homepage rebuilt from a study of the OLD site's homepage (owner: keep its elements, alignment and
// features, make them better; research/old-site-study-2026-12-09.md). Order follows the old page: breaking news, lead +
// 2x2, 4-across row, lead / ad + small list / two cards, newsletter, wide Hostinger strip, 2-col list, RSS | latest | RSS,
// navy "Top Reads" with category covers, Featured with white papers and ads, indigo "Whitepaper" band, More News.
// Better than the old page: no repeated stories (each block takes the next unused posts, the old one used random
// offsets and showed the same story twice), real alt text and sizes on images, no layout shift, server-rendered RSS.
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getLatestPosts, getLatestByCategorySlug, isWhitePaper, postHref, strip, type Post } from "@/lib/wp";
import { GridCard, ListCard, SmallItem, BlockHead } from "@/components/classic/Cards";
import HostingerAd from "@/components/classic/HostingerAd";
import RssBox from "@/components/classic/RssBox";
import Newsletter from "@/components/Newsletter";
import { FEEDS } from "@/lib/rss";
import { categoryCover } from "@/lib/categoryCovers";

const TOP_CATS = [
  { slug: "technology", name: "Technology" },
  { slug: "marketing", name: "Marketing" },
  { slug: "artificial-intelligence", name: "Artificial Intelligence" },
  { slug: "politics", name: "Politics" },
  { slug: "white-paper", name: "White Paper" },
];

export default async function Home() {
  const [all, whitePapers] = await Promise.all([getLatestPosts(60), getLatestByCategorySlug("white-paper", 8)]);
  const news = all.filter((p) => !isWhitePaper(p));
  // Each block takes the next unused stories, in page order (no story shown twice).
  const sizes = [1, 4, 4, 1, 2, 2, 4, 5, 1, 2, 1, 4, 8];
  const blocks = sizes.map((n, k) => { const start = sizes.slice(0, k).reduce((a, b) => a + b, 0); return news.slice(start, start + n); });
  const take = (k: number) => blocks[k];

  const breaking = news.slice(0, 5);
  const lead = take(0)[0];
  const four = take(1);
  const row4 = take(2);
  const lead2 = take(3)[0];
  const small2 = take(4);
  const side2 = take(5);
  const list4 = take(6);
  const classic = take(7);
  const topBig = take(8)[0];
  const top2 = take(9);
  const featBig = take(10)[0];
  const feat4 = take(11);
  const more = take(12);
  const wpLeft = whitePapers.slice(0, 3);
  const wpRight = whitePapers.slice(3, 5);
  const wpBand = whitePapers.slice(5, 8).length === 3 ? whitePapers.slice(5, 8) : whitePapers.slice(0, 3);

  return (
    <>
      {breaking.length > 0 && (
        <div className="c-breaking">
          <div className="wrap">
            <span className="c-breaking-tag">Breaking News</span>
            <Link href={postHref(breaking[0])}>{strip(breaking[0].title.rendered, 160)}</Link>
          </div>
        </div>
      )}

      <div className="wrap">
        <section className="c-sec c-g c-top" aria-label="Top stories">
          {lead && <GridCard p={lead} size="xl" excerpt={170} priority sizes="(max-width:960px) 100vw, 640px" />}
          <div className="c-g c-g2">{four.map((p, n) => <GridCard key={p.id} p={p} size="s" priority={n < 2} sizes="(max-width:700px) 100vw, 310px" />)}</div>
        </section>

        <hr className="c-rule" />
        <section className="c-g c-g4" aria-label="More top stories">{row4.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:700px) 100vw, 310px" />)}</section>
        <hr className="c-rule" />

        <section className="c-sec c-g c-trio" aria-label="Latest">
          {lead2 && <GridCard p={lead2} size="l" excerpt={170} sizes="(max-width:960px) 100vw, 560px" />}
          <div>
            <HostingerAd variant="box" />
            <div style={{ marginTop: 18 }}>{small2.map((p) => <SmallItem key={p.id} p={p} excerpt={110} />)}</div>
          </div>
          <div className="c-g">{side2.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:700px) 100vw, 300px" />)}</div>
        </section>
      </div>

      <section className="c-nl" id="newsletter" aria-labelledby="nl-h">
        <div className="wrap">
          <h2 id="nl-h">Always Stay Up to Date</h2>
          <p>Subscribe to our newsletter to get our newest articles instantly.</p>
          <Newsletter />
        </div>
      </section>

      <HostingerAd variant="wide" />

      <div className="wrap">
        <section className="c-sec c-g c-g2" aria-label="In the news">{list4.map((p) => <ListCard key={p.id} p={p} />)}</section>

        <section className="c-sec c-g c-cols3" aria-label="Latest news">
          <RssBox url={FEEDS.verge} max={5} />
          <div>
            <h2 className="c-widget-h">Latest From The Tech Marketer</h2>
            {classic[0] && <GridCard p={classic[0]} size="l" excerpt={170} sizes="(max-width:960px) 100vw, 480px" />}
            <div style={{ marginTop: 10 }}>{classic.slice(1).map((p) => <SmallItem key={p.id} p={p} excerpt={120} />)}</div>
          </div>
          <RssBox url={FEEDS.wired} max={5} />
        </section>
      </div>

      <section className="c-band c-band-navy" aria-labelledby="tr-h">
        <div className="wrap">
          <div className="c-bh"><h2 id="tr-h"><span className="c-bh-dot" aria-hidden="true" />Top Reads</h2></div>
          {topBig && <ListCard p={topBig} excerpt={170} sizes="(max-width:700px) 40vw, 520px" />}
          <hr className="c-rule" />
          <div className="c-g c-g2">{top2.map((p) => <ListCard key={p.id} p={p} />)}</div>
          <hr className="c-rule" />
          <nav className="c-cats" aria-label="Top categories">
            {TOP_CATS.map((c) => {
              const img = categoryCover(c.slug);
              return (
                <Link key={c.slug} href={`/category/${c.slug}/`}>
                  {img && <img src={img} alt="" width={615} height={410} loading="lazy" decoding="async" />}
                  <span>{c.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="wrap">
        <section className="c-sec c-g c-feat" aria-label="Featured">
          <div className="c-g">
            <HostingerAd variant="box" />
            {wpLeft.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:960px) 100vw, 300px" />)}
          </div>
          <div>
            <BlockHead title="Featured" href="/category/technology/" />
            {featBig && <GridCard p={featBig} size="l" sizes="(max-width:960px) 100vw, 560px" />}
            <div className="c-g" style={{ marginTop: 24 }}>{feat4.map((p) => <ListCard key={p.id} p={p} />)}</div>
          </div>
          <div className="c-g">
            <div className="c-nl-side"><h2 className="c-widget-h">Newsletter</h2><Newsletter /></div>
            {wpRight.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:960px) 100vw, 300px" />)}
            <HostingerAd variant="box" />
          </div>
        </section>
      </div>

      {wpBand.length > 0 && (
        <section className="c-band c-band-indigo" aria-label="Whitepaper">
          <div className="wrap">
            <BlockHead title="Whitepaper" href="/category/white-paper/" />
            <div className="c-g c-g3">{wpBand.map((p: Post) => <GridCard key={p.id} p={p} size="m" excerpt={140} sizes="(max-width:700px) 100vw, 400px" />)}</div>
          </div>
        </section>
      )}

      <div className="wrap">
        <section className="c-sec" aria-labelledby="mn-h">
          <div className="c-bh"><h2 id="mn-h"><span className="c-bh-dot" aria-hidden="true" />More News</h2></div>
          <div className="c-g c-g4">{more.map((p) => <GridCard key={p.id} p={p} size="s" sizes="(max-width:700px) 100vw, 310px" />)}</div>
          <div className="c-more"><Link className="c-btn" href="/category/technology/page/2/">Show more stories</Link></div>
        </section>
      </div>
    </>
  );
}
