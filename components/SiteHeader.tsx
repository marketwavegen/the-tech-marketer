"use client";
// HANDOFF (2026-11-19): 2026 design header: utility bar (date, Newsletter, search, theme), real logo (public/logo-wordmark.webp (623x64), from brand/ttm-wordmark.svg), live menu with submenus, mobile drawer. LEFT: search runs on WordPress (?s=) until the coded frontend has its own search page.
import { useEffect, useState } from "react";
import Link from "next/link";
/* eslint-disable @next/next/no-img-element */
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import TodayDate from "./TodayDate";
import { menu, MenuItem } from "@/lib/menu";

function NavLink({ item, active }: { item: MenuItem; active?: boolean }) {
  if (item.wp) return <a href={item.href}>{item.label}</a>; // relative: proxy.ts passes it to WordPress on the same host
  return <Link href={item.href!} aria-current={active ? "page" : undefined}>{item.label}</Link>;
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);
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
      <div className="util">
        <div className="wrap">
          <TodayDate />
          <div className="util-right">
            <Link href="/#newsletter">Newsletter</Link>
            <Link className="icon-btn" href="/search/" aria-label="Search the site"><SearchIcon /></Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <header className="hdr">
        <div className="wrap">
          <div className="hdr-bar">
            <Link href="/" className="logo-link" aria-label="The Tech Marketer, home">
              <img className="logo-img" src="/logo-wordmark.webp" alt="The Tech Marketer" width={623} height={64} decoding="async" />
              <span className="logo-tag" aria-hidden="true">Bridging worlds.<br />Your ally in digital excellence</span>
            </Link>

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

            <button type="button" className="icon-btn menu-btn" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>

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
