// Category page 2 and later, at the WordPress URL shape /category/<slug>/page/<n>/.
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/lib/wp";
import CategoryView from "@/components/CategoryView";

export async function generateStaticParams() {
  return [{ slug: "white-paper", n: "2" }];
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]/page/[n]">) {
  const { slug, n } = await params;
  const c = await getCategoryBySlug(slug);
  return c ? { title: `${c.name} - Page ${n}`, alternates: { canonical: `/category/${slug}/page/${n}/` } } : {};
}

export default async function CategoryPaged({ params }: PageProps<"/category/[slug]/page/[n]">) {
  const { slug, n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 2) notFound();
  return <CategoryView slug={slug} page={page} />;
}
