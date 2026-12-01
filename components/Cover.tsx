// HANDOFF (2026-12-01): Cover image served straight from WordPress's own resized copies (see featured() in lib/wp.ts).
// Plain <img> on purpose: next/image with `unoptimized` drops srcSet, and going through /_next/image timed out on cold loads.
/* eslint-disable @next/next/no-img-element */
import type { Cover as CoverData } from "@/lib/wp";

export default function Cover({ f, className, sizes, alt, priority = false }: { f: CoverData; className?: string; sizes: string; alt?: string; priority?: boolean }) {
  return (
    <img
      className={className}
      src={f.src}
      srcSet={f.srcSet}
      sizes={sizes}
      alt={alt ?? f.alt}
      width={f.w}
      height={f.h}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
