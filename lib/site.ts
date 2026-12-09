export const SITE_NAME = "The Tech Marketer";
export const TAGLINE = "Bridging worlds. Your ally in digital excellence.";

// platform -> profile URL, as on the old site's header and footer (checked 2026-12-09). Facebook is "#" there (no page yet),
// so it is left out until a real page exists.
export const SOCIAL: Record<string, string> = {
  instagram: "https://www.instagram.com/thetechmarketer_ttm/",
  linkedin: "https://www.linkedin.com/company/thetechmarketer/",
};

// Policy pages live in WordPress and do NOT exist yet. Flip `enabled` to true once each page is published.
export const POLICY_LINKS: { label: string; href: string; enabled: boolean }[] = [
  { label: "Editorial policy", href: "/editorial-policy/", enabled: false },
  { label: "Corrections", href: "/corrections/", enabled: false },
  { label: "Sponsored content and affiliate disclosure", href: "/sponsored-content-and-affiliate-disclosure/", enabled: false },
  { label: "AI content policy", href: "/ai-content-policy/", enabled: false },
];
