// HANDOFF (2026-12-09): Category cover images (owner: "for each category we have to make an image").
// The five the old site already had live in WordPress uploads (2025/12). The new ones (brand/category-covers/new/web)
// are uploaded to the NEW WordPress under /wp-content/uploads/category-covers/<slug>.webp; add a slug to NEW_COVERS
// only after its file is on the server. Categories without a cover fall back to their newest story's image.
const OLD: Record<string, string> = {
  technology: "/wp-content/uploads/2025/12/Technology-category-Cover-.png",
  "white-paper": "/wp-content/uploads/2025/12/Whitepaper-category-Cover-.png",
  "artificial-intelligence": "/wp-content/uploads/2025/12/AI-category-Cover-.png",
  politics: "/wp-content/uploads/2025/12/Politics-category-Cover-.png",
  marketing: "/wp-content/uploads/2025/12/Marketing-category-Cover-.png",
};
// Uploaded to the new WordPress 2026-12-09 (34 covers, made with Codex, checked by eye).
export const NEW_COVERS: string[] = [
  "breaking-news", "business", "climate", "cloud", "crime", "cryptocurrency", "cybersecurity", "entertainment", "fashion", "finance", "gadget", "gadgets", "gaming", "geopolitics", "health", "iot", "logistics", "manufacturing", "markets", "media", "mobile", "news", "news-2", "policy", "science", "smartphone", "space", "sports", "supply-chain", "tech-news", "travel", "u-s-news", "weather", "world",
];

export function categoryCover(slug: string): string | null {
  if (OLD[slug]) return OLD[slug];
  return NEW_COVERS.includes(slug) ? `/wp-content/uploads/category-covers/${slug}.webp` : null;
}
