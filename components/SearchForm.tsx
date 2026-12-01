import "@/app/styles/search.css";

// Plain GET form to /search/: works without JavaScript.
export default function SearchForm({ q = "", autoFocus = false }: { q?: string; autoFocus?: boolean }) {
  return (
    <form className="sf" action="/search/" method="get" role="search">
      <label htmlFor="site-q" className="sf-label">Search The Tech Marketer</label>
      <div className="sf-row">
        <input id="site-q" className="sf-input" type="search" name="q" defaultValue={q} maxLength={100} autoComplete="off" autoFocus={autoFocus} placeholder="Search stories, topics, companies" />
        <button type="submit" className="sf-btn">Search</button>
      </div>
    </form>
  );
}
