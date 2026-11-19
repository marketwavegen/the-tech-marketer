// HANDOFF (2026-11-19): White-paper card. Links go to WordPress (MetForm forms live there). LEFT: page-count tag and cover art if the owner supplies them.
import Image from "next/image";
import { Post, featured, strip, postHref } from "@/lib/wp";

// Links go to WordPress (pass-through) because each white paper has its own MetForm lead form.
export default function WhitePaperCard({ p, priority = false }: { p: Post; priority?: boolean }) {
  const f = featured(p);
  return (
    <article className="wp-card">
      <a href={postHref(p)} className="wp-cover" tabIndex={-1} aria-hidden="true">
        {f ? <Image src={f.src} alt="" width={640} height={360} sizes="(max-width:700px) 100vw, (max-width:960px) 50vw, 360px" priority={priority} /> : <div className="ph" />}
      </a>
      <div className="wp-body">
        <span className="kicker">White paper</span>
        <h2><a href={postHref(p)}>{strip(p.title.rendered, 150)}</a></h2>
        <p>{strip(p.excerpt.rendered.replace(/^\s*<p>\s*Introduction\s*/i, "<p>"), 150)}</p>
        <a className="btn" href={postHref(p)}>Get the white paper</a>
      </div>
    </article>
  );
}
