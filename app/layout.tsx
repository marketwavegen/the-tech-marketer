// HANDOFF (2026-11-19): Root layout, re-skinned to the 2026 design: Source Serif 4 + Libre Franklin via next/font, theme script (no flash), header, real footer. Pages wrap their own content (full-width bands need it). LEFT: consent bar, AdSense slots, Tag Manager.
import type { Metadata, Viewport } from "next";
import { Oswald, Montserrat } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ConsentBar from "@/components/ConsentBar";
import Script from "next/script";
import "./globals.css";
import "./styles/classic.css";
import { WP } from "@/lib/wp";

// Owner 2026-12-09: back to the old site's look: Oswald for headlines, Montserrat for text (the old Foxiz theme fonts).
// --font-serif keeps its name so every heading rule picks up Oswald without renaming.
const serif = Oswald({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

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

// Consent Mode v2: declared BEFORE any Google tag. Defines dataLayer/gtag, sets everything denied, then restores a saved
// choice (cookie ttm_consent) synchronously. Loads no external code by itself.
const consentScript = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});try{var m=document.cookie.match(/(?:^|; )ttm_consent=([^;]*)/);if(m){var c=JSON.parse(decodeURIComponent(m[1]));if(c&&c.v===1&&typeof c.t==='number'&&Date.now()-c.t<31536000000){var a=c.advertising?'granted':'denied',n=c.analytics?'granted':'denied';gtag('consent','update',{ad_storage:a,ad_user_data:a,ad_personalization:a,analytics_storage:n})}}}catch(e){}`;
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const WP_ORIGIN = new URL(WP).origin;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Cover images come straight from WordPress's uploads: open that connection early (saves the DNS + TLS wait on the main image). */}
        <link rel="preconnect" href={WP_ORIGIN} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: consentScript }} />
      </head>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
        <ConsentBar />
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga-config" strategy="afterInteractive">{`gtag('js',new Date());gtag('config','${GA_ID}');`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
