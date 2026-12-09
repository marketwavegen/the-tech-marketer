// HANDOFF (2026-12-09): news categories use the old site's header (title left, category cover right on a dot pattern),
// a 3-across grid with excerpts and the wide Hostinger strip after the first six (study of the old category page).
// HANDOFF (2026-11-19): Category listing + White-paper library (2026 design). Page links use the WordPress shape /category/<slug>/page/<n>/ so URLs stay identical. Library search filters the papers on this page only (no site search yet).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryBySlug, getCategoryPage, type Term } from "@/lib/wp";
/* eslint-disable @next/next/no-img-element */
import { GridCard } from "@/components/classic/Cards";
import HostingerAd from "@/components/classic/HostingerAd";
import { categoryCover } from "@/lib/categoryCovers";
import { featured } from "@/lib/wp";
import WhitePaperCard, { WhitePaperFeatured } from "@/components/WhitePaperCard";
import LibrarySearch from "@/components/LibrarySearch";

const PER_PAGE = 12;

function Pager({ c, page, pages }: { c: Term; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? `/category/${c.slug}/` : `/category/${c.slug}/page/${n}/`);
  const nums = Array.from(new Set([1, 2, 3, page - 1, page, page + 1, pages])).filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push("gap"); out.push(n); });
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 ? <Link href={href(page - 1)}>Previous</Link> : <span className="off">Previous</span>}
      {out.map((n, i) => n === "gap" ? <span key={`g${i}`} className="off">…</span> : <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined}>{n}</Link>)}
      {page < pages ? <Link href={href(page + 1)}>Next</Link> : <span className="off">Next</span>}
    </nav>
  );
}

export default async function CategoryView({ slug, page }: { slug: string; page: number }) {
  const c = await getCategoryBySlug(slug);
  if (!c || page < 1) notFound();
  const { posts, pages } = await getCategoryPage(c.id, page, PER_PAGE);
  if (!posts.length) notFound();

  if (slug === "white-paper") {
    const [first, ...others] = posts;
    const list = page === 1 ? others : posts;
    return (
      <div className="wrap">
        <header className="page-head">
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>White Paper</span></nav>
          <h1>Visionary Vault: White Papers</h1>
          <p>Research, guides and reports from technology and industry leaders.</p>
          {/* TODO(owner review): disclosure wording below needs owner/legal review before launch. */}
          <p className="wp-disclosure">White papers are sponsored content provided by the companies named on each card.</p>
          <p className="count">{c.count.toLocaleString("en-US")} white papers{page > 1 ? ` · page ${page} of ${pages}` : ""}</p>
        </header>
        <LibrarySearch />
        {page === 1 && first && <WhitePaperFeatured p={first} />}
        <section aria-labelledby="all-h">
          <h2 id="all-h" className="sec-title">All white papers</h2>
          <div className="wp-grid" id="wp-grid">{list.map((p) => <WhitePaperCard key={p.id} p={p} />)}</div>
        </section>
        <Pager c={c} page={page} pages={pages} />
      </div>
    );
  }

  const cover = categoryCover(c.slug) ?? featured(posts[0])?.src ?? null;
  const top = posts.slice(0, 6);
  const rest = posts.slice(6);
  return (
    <>
      <header className="c-cat-head">
        <div className="wrap">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>{c.name}</span></nav>
            <h1>{c.name}</h1>
            <p>{c.count.toLocaleString("en-US")} stories{page > 1 ? ` · page ${page} of ${pages}` : ""}</p>
          </div>
          {cover && <div className="c-cat-cover"><img src={cover} alt="" width={615} height={410} decoding="async" fetchPriority="high" /></div>}
        </div>
      </header>
      <div className="wrap">
        <section className="c-sec" aria-labelledby="cat-top-h">
          <div className="c-bh"><h2 id="cat-top-h"><span className="c-bh-dot" aria-hidden="true" />{page === 1 ? `Top ${c.name} News` : `${c.name} News`}</h2></div>
          <div className="c-g c-g3">{top.map((p, n) => <GridCard key={p.id} p={p} size="m" excerpt={130} priority={n < 3} sizes="(max-width:700px) 100vw, 400px" />)}</div>
        </section>
      </div>
      <HostingerAd variant="wide" />
      <div className="wrap">
        {rest.length > 0 && <section className="c-sec c-g c-g3" aria-label={`More ${c.name} news`}>{rest.map((p) => <GridCard key={p.id} p={p} size="m" excerpt={130} sizes="(max-width:700px) 100vw, 400px" />)}</section>}
        <Pager c={c} page={page} pages={pages} />
      </div>
    </>
  );
}
