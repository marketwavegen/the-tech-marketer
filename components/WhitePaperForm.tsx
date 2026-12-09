// Workstream B. Server component (contract: default export WhitePaperForm({ post })). It reads the MetForm definition
// from the white paper's WordPress content and renders the coded form; submissions go through /api/whitepaper-form/ to
// MetForm's own endpoint, so WordPress keeps storing, mailing and delivering the paper.
import type { Post } from "@/lib/wp";
import { downloadLink, parseForm } from "@/lib/whitepaperForm";
import WhitePaperFormClient from "./WhitePaperFormClient";
import "@/app/styles/whitepaper-form.css";

export default function WhitePaperForm({ post }: { post: Post }) {
  const def = parseForm(post.content.rendered);
  const original = `/${post.slug}/?wp=1`;
  if (!def) {
    // Owner 2026-12-09: every white paper uses the new design. Papers without a MetForm form get their download
    // button (if WordPress has one); papers with neither show no form box (their old Formidable form no longer works
    // anywhere, live included).
    const dl = downloadLink(post.content.rendered);
    if (!dl) return null;
    return (
      <p className="wpf-download">
        <a className="btn wpf-download-btn" href={dl} target="_blank" rel="noopener">Download the white paper</a>
      </p>
    );
  }
  return <WhitePaperFormClient def={def} slug={post.slug} originalHref={original} />;
}
