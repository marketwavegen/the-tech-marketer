// HANDOFF (2026-11-19): Homepage, OLD structure (lead + Top headlines + Latest + White papers + Topics). LEFT: re-skin to the approved Stitch 2026 design once approved (tabbed feed, Most Read, blue newsletter band, dark white-paper band, topic modules). See HANDOFF.md section 7.
import Link from "next/link";
import { getLatestPosts, getLatestByCategorySlug, getCategories } from "@/lib/wp";
import PostCard from "@/components/PostCard";
import PostRow from "@/components/PostRow";

export default async function Home() {
  const [posts, whitePapers, cats] = await Promise.all([getLatestPosts(24), getLatestByCategorySlug("white-paper", 4), getCategories()]);
  const [lead, ...rest] = posts;
  const headlines = rest.slice(0, 5);
  const latest = rest.slice(5, 17);
  return (
    <div className="home">
      <section className="top">
        {lead && <PostCard p={lead} priority size="lg" />}
        <aside className="headlines" aria-label="Top headlines">
          <h2 className="sec-title">Top headlines</h2>
          {headlines.map((p) => <PostRow key={p.id} p={p} />)}
        </aside>
      </section>

      <section className="main-col">
        <h2 className="sec-title">Latest</h2>
        {/* On phones the headline list is hidden above, so show those stories here too */}
        <div className="mobile-only">{headlines.map((p) => <PostRow key={`m${p.id}`} p={p} />)}</div>
        {latest.map((p) => <PostRow key={p.id} p={p} />)}
      </section>

      <aside className="side-col">
        <h2 className="sec-title">White papers <Link href="/category/white-paper/">View all</Link></h2>
        <div className="card-grid" style={{ marginTop: 14 }}>
          {whitePapers.slice(0, 3).map((p) => <PostCard key={p.id} p={p} />)}
        </div>
        <h2 className="sec-title" style={{ marginTop: 28 }}>Topics</h2>
        <div className="chips">{cats.slice(0, 14).map((c) => <Link key={c.id} href={`/category/${c.slug}/`}>{c.name}</Link>)}</div>
      </aside>
    </div>
  );
}
