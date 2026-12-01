import { cacheLife } from "next/cache";
import { wp, FIELDS, type Post } from "@/lib/wp";

export const PER_PAGE = 12;

// One page of WordPress search results. Cached per (query, page).
export async function searchPosts(q: string, page: number) {
  "use cache";
  cacheLife("minutes");
  const { data, total } = await wp<Post[]>(
    `/posts?search=${encodeURIComponent(q)}&per_page=${PER_PAGE}&page=${page}&_embed=1&_fields=${FIELDS}`,
  );
  return { posts: Array.isArray(data) ? data : [], total, pages: Math.max(1, Math.ceil(total / PER_PAGE)) };
}
