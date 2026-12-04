import { cacheLife, cacheTag } from "next/cache";
import { wp, FIELDS, type Post } from "@/lib/wp";

// Homepage topic rows, in priority order. Slugs are looked up live because WordPress has two
// categories named "Logistics" (id 1152 slug `logistics`, id 1153 slug `logistics-logistics`);
// every slug listed here is merged into one row. "View all" goes to `slug`.
export type Topic = { key: string; label: string; slug: string; slugs: string[] };
export const TOPICS: Topic[] = [
  { key: "ai", label: "Artificial Intelligence", slug: "artificial-intelligence", slugs: ["artificial-intelligence"] },
  { key: "marketing", label: "Marketing", slug: "marketing", slugs: ["marketing"] },
  { key: "supply-chain", label: "Supply Chain & Logistics", slug: "supply-chain", slugs: ["supply-chain", "logistics", "logistics-logistics"] },
  { key: "manufacturing", label: "Manufacturing", slug: "manufacturing", slugs: ["manufacturing"] },
  { key: "business", label: "Business", slug: "business", slugs: ["business"] },
];

const WHITE_PAPER_CAT = 54; // excluded from every news list (white papers have their own band)

async function idsForSlugs(slugs: string[]) {
  const { data } = await wp<{ id: number }[]>(`/categories?slug=${slugs.map(encodeURIComponent).join(",")}&_fields=id`);
  return data.map((c) => c.id);
}

// Newest posts of a topic (several category ids allowed), white papers excluded.
export async function getTopicPosts(slugs: string[], perPage = 14) {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const ids = await idsForSlugs(slugs);
  if (!ids.length) return [] as Post[];
  const { data } = await wp<Post[]>(`/posts?per_page=${perPage}&categories=${ids.join(",")}&categories_exclude=${WHITE_PAPER_CAT}&_embed=1&_fields=${FIELDS}`);
  return data;
}

// Hand-picked lead: an editor adds the WordPress tag "lead-story" to a post. The newest such post
// is the homepage lead for 7 days after it was published; after that (or with no tag in use) the
// homepage falls back to the newest news post.
export async function getLeadStory() {
  "use cache";
  cacheLife("content");
  cacheTag("wp");
  const { data: tag } = await wp<{ id: number }[]>(`/tags?slug=lead-story&_fields=id`);
  if (!tag[0]) return null;
  const { data } = await wp<Post[]>(`/posts?tags=${tag[0].id}&per_page=1&categories_exclude=${WHITE_PAPER_CAT}&_embed=1&_fields=${FIELDS}`);
  const p = data[0];
  if (!p?.date_gmt) return null;
  return Date.now() - Date.parse(p.date_gmt + "Z") <= 7 * 86_400_000 ? p : null;
}
