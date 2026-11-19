// HANDOFF (2026-11-19): Root layout: theme script (no flash), SiteHeader, footer. LEFT: footer is a placeholder; real footer links are listed in HANDOFF.md section 7. Consent bar not built. AdSense/Tag Manager not added (AdSense is not active on the live site).
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: { default: "Technology News & AI Updates | The Tech Marketer", template: "%s - The Tech Marketer" },
  description: "Technology news, AI updates, marketing and business insights.",
  alternates: { types: { "application/rss+xml": "/feed/" } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0c0f14" }],
};

// Runs before first paint: saved choice, else the system setting. No flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('ttm-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <SiteHeader />
        <main className="wrap">{children}</main>
        <footer className="ftr"><div className="wrap">
          <p><Link href="/feed/">RSS</Link><Link href="/category/white-paper/">White Papers</Link></p>
          <p>© The Tech Marketer. Prototype: coded frontend, content from WordPress.</p>
        </div></footer>
      </body>
    </html>
  );
}
