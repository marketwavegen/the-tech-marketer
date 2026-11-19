// HANDOFF (2026-11-19): Menu copied BY HAND from the live WordPress main menu (2026-11-16). LEFT: read it from WordPress so editors keep managing it there; add the 45 categories as a mega-menu.
// Mirrors the live WordPress "Main Menu". In production this is read from WordPress
// (menu API) so editors keep managing it there. `wp: true` = a WordPress page that the
// routing layer passes through, so in this prototype it points at the live site.
export const WP_ORIGIN = "https://thetechmarketer.com";

export type MenuItem = { label: string; href?: string; wp?: boolean; children?: MenuItem[] };

export const menu: MenuItem[] = [
  { label: "Home", href: "/" },
  { label: "Technology", href: "/category/technology/" },
  { label: "Entertainment", children: [
    { label: "Memes", href: "/memes/", wp: true },
    { label: "Quiz", href: "/quiz/", wp: true },
  ] },
  { label: "Marketing", href: "/category/marketing/" },
  { label: "Politics", href: "/category/politics/" },
  { label: "Visionary Vault", children: [
    { label: "Whitepaper", href: "/category/white-paper/" },
  ] },
];
