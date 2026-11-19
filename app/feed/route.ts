import { getLatestPosts } from "@/lib/wp";
import { buildFeed } from "@/lib/feed";

export async function GET() {
  const posts = await getLatestPosts(30);
  return new Response(buildFeed("The Tech Marketer", "/feed/", posts), { headers: { "Content-Type": "application/rss+xml; charset=UTF-8" } });
}
