import { getCategoryBySlug, getLatestPosts } from "@/lib/wp";
import { buildFeed } from "@/lib/feed";

export async function generateStaticParams() {
  return [{ slug: "technology" }, { slug: "white-paper" }];
}

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCategoryBySlug(slug);
  if (!c) return new Response("Not found", { status: 404 });
  const posts = await getLatestPosts(30, c.id);
  return new Response(buildFeed(`The Tech Marketer: ${c.name}`, `/category/${slug}/feed/`, posts), { headers: { "Content-Type": "application/rss+xml; charset=UTF-8" } });
}
