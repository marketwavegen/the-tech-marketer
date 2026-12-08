// HANDOFF (2026-11-19): Footer with the real live-site links (HANDOFF.md section 7). Links to WordPress pages point at the live site until the routing layer passes them through.
import Link from "next/link";
/* eslint-disable @next/next/no-img-element */
import { CookieSettingsButton } from "@/components/ConsentBar";
import { SOCIAL, POLICY_LINKS } from "@/lib/site";

type L = { label: string; href: string; wp?: boolean };
const cols: { title: string; links: L[] }[] = [
  { title: "Work with us", links: [
    // Hrefs checked against the live footer 2026-11-19: these four all go to Contact Us there.
    { label: "Advertise With Us", href: "/contact-us/", wp: true },
    // Live site links this to "#" (dead). Points at the homepage sign-up band instead.
    { label: "Newsletters", href: "/#newsletter" },
    { label: "Partnerships", href: "/contact-us/", wp: true },
    { label: "Brand Collaborations", href: "/contact-us/", wp: true },
    { label: "Press Enquiries", href: "/contact-us/", wp: true },
  ] },
  { title: "Topics", links: [
    { label: "Artificial Intelligence", href: "/category/artificial-intelligence/" },
    { label: "Technology", href: "/category/technology/" },
    { label: "Business", href: "/category/business/" },
    { label: "Politics", href: "/category/politics/" },
    { label: "Marketing", href: "/category/marketing/" },
    { label: "Science", href: "/category/science/" },
    { label: "Sports", href: "/category/sports/" },
    { label: "White Paper", href: "/category/white-paper/" },
  ] },
  { title: "Company", links: [
    { label: "About Us", href: "/about-us/", wp: true },
    { label: "Contact Us", href: "/contact-us/", wp: true },
    { label: "Privacy Policy", href: "/privacy-policy/", wp: true },
    { label: "Affiliate Disclaimer", href: "/affiliate-disclaimer/", wp: true },
    { label: "Legal", href: "/legal/", wp: true },
  ] },
];

export default function SiteFooter() {
  const social = Object.entries(SOCIAL).filter(([, url]) => url);
  const policies = POLICY_LINKS.filter((l) => l.enabled);
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-top">
          <div className="ftr-brand">
            <Link href="/" className="ftr-logo" aria-label="The Tech Marketer, home">
              <img src="/logo-wordmark.webp" alt="The Tech Marketer" width={623} height={64} loading="lazy" decoding="async" />
              <span className="logo-tag" aria-hidden="true">Bridging worlds.<br />Your ally in digital excellence</span>
            </Link>
            {social.length > 0 && (
              <ul className="ftr-social" aria-label="Follow us">
                {social.map(([name, url]) => <li key={name}><a href={url} rel="noopener" style={{ textTransform: "capitalize" }}>{name}</a></li>)}
              </ul>
            )}
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2>{c.title}</h2>
              <ul>{c.links.map((l) => <li key={l.label}>{l.wp ? <a href={l.href}>{l.label}</a> : <Link href={l.href}>{l.label}</Link>}</li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="ftr-bottom">
          <span>© 2026 The Tech Marketer. All rights reserved.</span>
          {policies.length > 0 && (
            <ul className="ftr-policies" aria-label="Policies">
              {policies.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}
            </ul>
          )}
          <CookieSettingsButton />
          <Link href="/feed/">RSS feed</Link>
        </div>
      </div>
    </footer>
  );
}
