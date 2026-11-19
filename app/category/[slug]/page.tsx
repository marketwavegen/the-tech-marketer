// HANDOFF (2026-11-19): Category page 1. 'white-paper' renders the White Paper library. Layout lives in components/CategoryView.tsx; page 2+ is app/category/[slug]/page/[n]/.
import { getCategoryBySlug, getCategories } from "@/lib/wp";
import CategoryView from "@/components/CategoryView";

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
  return <CategoryView slug={slug} page={1} />;
}
