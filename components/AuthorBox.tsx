// Author box under the tags. Named author: link to the WordPress author archive. House account: brand line.
import "@/app/styles/article.css";

const slugify = (n: string) => n.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export default function AuthorBox({ name }: { name: string | null }) {
  return (
    <div className="author">
      <div className="av" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-5 8-5s6.5 1 8 5" /></svg></div>
      <div>
        {name ? (
          <>
            <strong>{name}</strong>
            {/* Author archives stay on WordPress; slug is derived from the name (WordPress default). */}
            <a className="meta author-more" href={`/author/${slugify(name)}/`}>More from {name}</a>
          </>
        ) : (
          <>
            <strong>The Tech Marketer</strong>
            <span className="meta">Bridging worlds. Your ally in digital excellence.</span>
          </>
        )}
      </div>
    </div>
  );
}
