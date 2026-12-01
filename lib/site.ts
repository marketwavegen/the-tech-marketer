export const SITE_NAME = "The Tech Marketer";
export const TAGLINE = "Bridging worlds. Your ally in digital excellence.";

// platform -> profile URL. EMPTY on purpose: the real profiles are not known. The footer shows an icon only for non-empty entries.
export const SOCIAL: Record<string, string> = {};

// Policy pages live in WordPress and do NOT exist yet. Flip `enabled` to true once each page is published.
export const POLICY_LINKS: { label: string; href: string; enabled: boolean }[] = [
  { label: "Editorial policy", href: "/editorial-policy/", enabled: false },
  { label: "Corrections", href: "/corrections/", enabled: false },
  { label: "Sponsored content and affiliate disclosure", href: "/sponsored-content-and-affiliate-disclosure/", enabled: false },
  { label: "AI content policy", href: "/ai-content-policy/", enabled: false },
];
