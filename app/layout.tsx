// HANDOFF (2026-11-19): Root layout, re-skinned to the 2026 design: Source Serif 4 + Libre Franklin via next/font, theme script (no flash), header, real footer. Pages wrap their own content (full-width bands need it). LEFT: consent bar, AdSense slots, Tag Manager.
import type { Metadata, Viewport } from "next";
import { Source_Serif_4, Libre_Franklin } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Libre_Franklin({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://thetechmarketer.com"),
  // Large image previews matter for Google Discover. Set NOINDEX=1 on any staging copy so it is never indexed.
  robots: process.env.NOINDEX === "1"
    ? { index: false, follow: false }
    : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  title: { default: "Technology News & AI Updates | The Tech Marketer", template: "%s - The Tech Marketer" },
  description: "Technology news, AI updates, marketing and business insights.",
  alternates: { types: { "application/rss+xml": "/feed/" } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0f1114" }],
};

// Runs before first paint: saved choice, else the system setting. No flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('ttm-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
