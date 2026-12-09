"use client";
// HANDOFF (2026-12-09): Header in the OLD site's layout (owner: "old UI/UX is far better"): top row = the old logo image
// (public/ttm-mainlogo.png, same file as WordPress), social icons and a search box; second row = menu + theme toggle.
// Mobile: logo, search icon, menu button and drawer.
import { useEffect, useState } from "react";
import Link from "next/link";
/* eslint-disable @next/next/no-img-element */
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { SOCIAL } from "@/lib/site";
import { menu, MenuItem } from "@/lib/menu";

function NavLink({ item, active }: { item: MenuItem; active?: boolean }) {
  if (item.wp) return <a href={item.href}>{item.label}</a>; // relative: proxy.ts passes it to WordPress on the same host
  return <Link href={item.href!} aria-current={active ? "page" : undefined}>{item.label}</Link>;
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);
const SOCIAL_ICON: Record<string, React.ReactNode> = {
  instagram: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>,
  linkedin: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11H3zM9.5 9.75h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4z" /></svg>,
};
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<string | null>(null);

  useEffect(() => { setOpen(false); setSub(null); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setSub(null); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (it: MenuItem) => !!it.href && (it.href === "/" ? pathname === "/" : pathname.startsWith(it.href));

  return (
    <>
      <header className="hdr">
        <div className="wrap">
          <div className="hdr-bar">
            <Link href="/" className="logo-link" aria-label="The Tech Marketer, home">
              <img className="logo-img" src="/ttm-mainlogo.png" alt="The Tech Marketer" width={437} height={114} decoding="async" fetchPriority="high" />
            </Link>
            <div className="hdr-tools">
              <ul className="hdr-social" aria-label="Follow us">
                {Object.entries(SOCIAL).map(([name, url]) => (
                  <li key={name}><a href={url} target="_blank" rel="noopener" aria-label={name === "linkedin" ? "LinkedIn" : "Instagram"}>{SOCIAL_ICON[name]}</a></li>
                ))}
              </ul>
              <form className="hdr-search" action="/search/" role="search">
                <SearchIcon />
                <label htmlFor="hdr-q" className="sr-only">Search</label>
                <input id="hdr-q" name="q" type="search" placeholder="Search Headlines, News..." autoComplete="off" />
              </form>
              <Link className="icon-btn hdr-search-m" href="/search/" aria-label="Search the site"><SearchIcon /></Link>
            <button type="button" className="icon-btn menu-btn" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
            </div>
          </div>
        </div>
        <div className="hdr-nav">
          <div className="wrap">
            <nav aria-label="Main menu" className="desktop-nav">
              <ul>
                {menu.map((it) => it.children ? (
                  <li key={it.label} className="has-sub" data-open={sub === it.label}>
                    <button type="button" className="item" aria-expanded={sub === it.label} aria-haspopup="true" onClick={() => setSub(sub === it.label ? null : it.label)}>
                      {it.label}<Chevron />
                    </button>
                    <ul className="dd">{it.children.map((c) => <li key={c.label}><NavLink item={c} /></li>)}</ul>
                  </li>
                ) : <li key={it.label}><NavLink item={it} active={isActive(it)} /></li>)}
              </ul>
            </nav>

            <ThemeToggle />
          </div>
        </div>
        <div className="wrap">
          <nav id="mobile-menu" aria-label="Mobile menu" className="mnav" data-open={open}>
            <ul>
              {menu.map((it) => it.children ? (
                <li key={it.label}>
                  <button type="button" className="item" aria-expanded={sub === it.label} onClick={() => setSub(sub === it.label ? null : it.label)}>
                    <span>{it.label}</span><Chevron />
                  </button>
                  {sub === it.label && <ul className="sub">{it.children.map((c) => <li key={c.label}><NavLink item={c} /></li>)}</ul>}
                </li>
              ) : <li key={it.label}><NavLink item={it} active={isActive(it)} /></li>)}
              <li><Link href="/search/" aria-current={pathname.startsWith("/search") ? "page" : undefined}>Search</Link></li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
