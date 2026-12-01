// HANDOFF (2026-12-01): Homepage: lead + 2x2 image grid (Tech Times study), Latest with topic tabs, right rail (Editor's Picks when marked, Most Read with thumbnails, Business), AI strip, blue newsletter band, dark white-paper band.
// HANDOFF: Most Read is NOT real yet: it shows recent stories in order, labelled "Sample order" on the page, until analytics data is connected.
import Link from "next/link";
import { getLatestPosts, getLatestByCategorySlug, getEditorsPicks, strip, postHref, type Post } from "@/lib/wp";
import { LeadStory, Headline, RankedItem } from "@/components/PostCard";
import PostCard from "@/components/PostCard";
import PostRow from "@/components/PostRow";
import LatestTabs from "@/components/LatestTabs";
import Newsletter from "@/components/Newsletter";
import { WhitePaperDark } from "@/components/WhitePaperCard";
import TopicSection from "@/components/TopicSection";
import { TOPICS, getTopicPosts, getLeadStory } from "@/lib/topics";

const rows = (list: Post[]) => list.map((p) => <PostRow key={p.id} p={p} />);

export default async function Home() {
  const [posts, tech, business, ai, whitePapers, picksRaw, tagLead, ...topicPosts] = await Promise.all([
    getLatestPosts(40),
    getLatestByCategorySlug("technology", 6),
    getLatestByCategorySlug("business", 9),
    getLatestByCategorySlug("artificial-intelligence", 9),
    getLatestByCategorySlug("white-paper", 4),
    getEditorsPicks(4),
    getLeadStory(),
    ...TOPICS.map((t) => getTopicPosts(t.slugs)),
  ]);
  // White papers have their own band, so keep them out of the news lists.
  const news = posts.filter((p) => !(p._embedded?.["wp:term"]?.[0] ?? []).some((t) => t.slug === "white-paper"));
  // Lead: the hand-picked "lead-story" post if fresh (see lib/topics.ts), else the newest news post.
  const lead = tagLead ?? news[0];
  const rest = news.filter((p) => p.id !== lead?.id);
  const headlines = rest.slice(0, 4);
  const latest = rest.slice(4, 10);
  const mostRead = rest.slice(10, 15);
  const picks = picksRaw.filter((p) => p.id !== lead?.id);
  const bizMini = business.filter((p) => !news.slice(0, 15).some((n) => n.id === p.id) && p.id !== lead?.id).slice(0, 3);

  // Every story shown above or beside the topic rows is kept out of them, and out of earlier rows.
  const seen = new Set<number>([lead, ...headlines, ...latest, ...mostRead, ...picks, ...bizMini].filter(Boolean).map((p) => p!.id));
  const topics = TOPICS.map((t, i) => {
    const list = topicPosts[i].filter((p) => !seen.has(p.id)).slice(0, 5);
    if (list.length >= 3) list.forEach((p) => seen.add(p.id));
    return { t, list };
  }).filter((x) => x.list.length >= 3);

  return (
    <>
      <div className="wrap">
        <section className="home-top" aria-label="Top stories">
          {lead && <LeadStory p={lead} />}
          <div className="top-grid" aria-label="Top headlines">
            {headlines.map((p, i) => <PostCard key={p.id} p={p} compact priority={i < 2} />)}
          </div>
        </section>

        <div className="home-body">
          <div className="main-col">
            <LatestTabs tabs={[
              { key: "latest", label: "Latest", href: "", rows: rows(latest) },
              { key: "technology", label: "Technology", href: "/category/technology/", rows: rows(tech.slice(0, 6)) },
              { key: "business", label: "Business", href: "/category/business/", rows: rows(business.slice(0, 6)) },
              { key: "ai", label: "AI", href: "/category/artificial-intelligence/", rows: rows(ai.slice(0, 6)) },
            ]} />

            {topics.map(({ t, list }) => <TopicSection key={t.key} topic={t} posts={list} />)}
          </div>

          <aside className="rail" aria-label="More stories">
            {picks.length > 0 && (
              <section className="rail-block" aria-labelledby="ep-h">
                <h2 id="ep-h" className="sec-title">Editor&apos;s Picks</h2>
                {picks.map((p) => <Headline key={p.id} p={p} />)}
              </section>
            )}
            <section className="rail-block" aria-labelledby="mr-h">
              <h2 id="mr-h" className="sec-title">Most Read</h2>
              <p className="note">Sample order — ranking will come from site analytics</p>
              <ol className="most">{mostRead.map((p) => <RankedItem key={p.id} p={p} />)}</ol>
            </section>
            {bizMini.length > 0 && (
              <section className="rail-block" aria-labelledby="biz-h">
                <h2 id="biz-h" className="sec-title">Business <Link href="/category/business/">View all</Link></h2>
                <ul className="mini">{bizMini.map((p) => <li key={p.id}><Link href={postHref(p)}>{strip(p.title.rendered, 120)}</Link></li>)}</ul>
              </section>
            )}
          </aside>
        </div>
      </div>

      <Newsletter variant="band" />

      {whitePapers.length > 0 && (
        <section className="wp-band" aria-labelledby="wp-h">
          <div className="wrap">
            <h2 id="wp-h" className="sec-title">Visionary Vault: White Papers <Link href="/category/white-paper/">View all white papers →</Link></h2>
            <div className="wp-row">{whitePapers.map((p) => <WhitePaperDark key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
