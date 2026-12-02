// Workstream B. Server component (contract: default export WhitePaperForm({ post })). It reads the MetForm definition
// from the white paper's WordPress content and renders the coded form; submissions go through /api/whitepaper-form/ to
// MetForm's own endpoint, so WordPress keeps storing, mailing and delivering the paper.
import type { Post } from "@/lib/wp";
import { parseForm } from "@/lib/whitepaperForm";
import WhitePaperFormClient from "./WhitePaperFormClient";
import "@/app/styles/whitepaper-form.css";

export default function WhitePaperForm({ post }: { post: Post }) {
  const def = parseForm(post.content.rendered);
  const original = `/${post.slug}/?wp=1`;
  if (!def) {
    // Old papers have no form (an external link button) and unknown form widgets are never guessed at.
    return (
      <p className="wpf-fallback-only">
        <a href={original}>Open the form on the original page</a>
      </p>
    );
  }
  return <WhitePaperFormClient def={def} slug={post.slug} originalHref={original} />;
}
