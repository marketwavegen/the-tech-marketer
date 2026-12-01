import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import "@/app/styles/search.css";
import SearchForm from "@/components/SearchForm";
import PostRow from "@/components/PostRow";
import { getLatestPosts, getCategories, isWhitePaper } from "@/lib/wp";
import { searchPosts } from "./data";

export const metadata: Metadata = {
  title: "Search", // the layout adds " - The Tech Marketer"
  robots: { index: false, follow: true },
};

type SP = Promise<{ [k: string]: string | string[] | undefined }>;

export default function SearchPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="wrap search-page">
      {/* Without JavaScript the streamed results stay in hidden containers: reveal them and drop the loading note. */}
      <noscript><style>{`[id^="S:"]{display:block!important}.sr-loading{display:none}`}</style></noscript>
      <Suspense fallback={<Shell><p className="sr-note sr-loading" role="status">Loading results...</p></Shell>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function Shell({ q = "", focus = false, children }: { q?: string; focus?: boolean; children: React.ReactNode }) {
  return (
    <>
      <header className="page-head">
        <h1>Search</h1>
        <SearchForm q={q} autoFocus={focus} />
      </header>
      {children}
    </>
  );
}

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

async function Results({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const raw = first(sp.q);
  const q = raw.replace(/\s+/g, " ").trim().slice(0, 100);
  const page = Math.max(1, Math.min(500, parseInt(first(sp.page), 10) || 1));

  if (!("q" in sp)) {
    return <Shell focus><Latest lead="Type a word or phrase above to search every story." /></Shell>;
  }
  if (!q) {
    return (
      <Shell focus>
        <p className="sr-error" role="alert">Please type something to search for.</p>
        <Latest lead="Or start with the latest stories." />
      </Shell>
    );
  }

  const { posts, total, pages } = await searchPosts(q, page);
  if (!posts.length) {
    return (
      <Shell q={q}>
        <p className="sr-count" role="status">{page > 1 ? <>No more results for &ldquo;{q}&rdquo;.</> : <>No results for &ldquo;{q}&rdquo;.</>}</p>
        <p className="sr-note">Check the spelling, or try a shorter or more general word.</p>
        <Latest lead="Latest stories" />
      </Shell>
    );
  }

  const href = (n: number) => `/search/?q=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ""}`;
  return (
    <Shell q={q}>
      <p className="sr-count" role="status">
        {total.toLocaleString("en-US")} {total === 1 ? "result" : "results"} for &ldquo;{q}&rdquo;{pages > 1 ? ` · page ${page} of ${pages}` : ""}
      </p>
      <div className="sr-list">
        {posts.map((p) => (
          <div key={p.id} className="sr-item">
            {isWhitePaper(p) && <span className="sr-tag">White paper</span>}
            <PostRow p={p} />
          </div>
        ))}
      </div>
      {pages > 1 && (
        <nav className="pager" aria-label="Search pages">
          {page > 1 ? <Link href={href(page - 1)} rel="prev">Previous</Link> : <span className="off">Previous</span>}
          <span aria-current="page">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)} rel="next">Next</Link> : <span className="off">Next</span>}
        </nav>
      )}
    </Shell>
  );
}

async function Latest({ lead }: { lead: string }) {
  const [posts, cats] = await Promise.all([getLatestPosts(6), getCategories()]);
  return (
    <>
      <p className="sr-note">{lead}</p>
      {cats.length > 0 && (
        <ul className="sr-topics" aria-label="Topics">
          {cats.filter((c) => c.slug !== "uncategorized").slice(0, 8).map((c) => (
            <li key={c.id}><Link href={`/category/${c.slug}/`}>{c.name}</Link></li>
          ))}
        </ul>
      )}
      <div className="sr-list">{posts.map((p) => <PostRow key={p.id} p={p} />)}</div>
    </>
  );
}
