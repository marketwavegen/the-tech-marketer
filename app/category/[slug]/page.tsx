// HANDOFF (2026-11-19): Category page; slug 'white-paper' renders the White Papers library (cards link to WordPress). LEFT: pagination (shows 24/30 newest only), nested categories, filters.
import { notFound } from "next/navigation";
import { getCategoryBySlug, getLatestPosts, getCategories } from "@/lib/wp";
import PostCard from "@/components/PostCard";
import PostRow from "@/components/PostRow";
import WhitePaperCard from "@/components/WhitePaperCard";

export async function generateStaticParams() {
  return (await getCategories()).slice(0, 9).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const c = await getCategoryBySlug(slug);
  return c ? { title: c.name, alternates: { canonical: `/category/${slug}/`, types: { "application/rss+xml": `/category/${slug}/feed/` } } } : {};
}

export default async function Category({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) notFound();
  const posts = await getLatestPosts(slug === "white-paper" ? 30 : 24, c.id);

  if (slug === "white-paper") {
    return (
      <div>
        <header className="lib-head">
          <span className="kicker">Visionary Vault</span>
          <h1>White Papers</h1>
          <p>In-depth guides, research and playbooks from leading technology and industrial companies. Each download is free; fill in a short form to get your copy.</p>
          <div className="links"><a href="/category/white-paper/feed/">RSS feed</a></div>
        </header>
        <div className="wp-grid">{posts.map((p, i) => <WhitePaperCard key={p.id} p={p} priority={i < 3} />)}</div>
      </div>
    );
  }

  const [lead, ...rest] = posts;
  return (
    <div style={{ paddingTop: 16 }}>
      <h1 className="page-title">{c.name}</h1>
      {lead && <PostCard p={lead} priority size="lg" />}
      <div style={{ marginTop: 20 }}>{rest.map((p) => <PostRow key={p.id} p={p} />)}</div>
    </div>
  );
}
