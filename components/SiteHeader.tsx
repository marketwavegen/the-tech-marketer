"use client";
// HANDOFF (2026-11-19): Real logo (public/logo.png), live menu with submenus, mobile drawer, theme toggle. DONE and checked at 375px and 1280px. LEFT: search overlay, Subscribe button, sticky condensing, dark-mode logo plate is a white chip (a true dark logo is an open item).
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { menu, WP_ORIGIN, MenuItem } from "@/lib/menu";

function NavLink({ item }: { item: MenuItem }) {
  if (item.wp) return <a href={`${WP_ORIGIN}${item.href}`}>{item.label}</a>;
  return <Link href={item.href!}>{item.label}</Link>;
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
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

  return (
    <header className="hdr">
      <div className="wrap">
        <div className="hdr-bar">
          <Link href="/" className="logo-link" aria-label="The Tech Marketer, home">
            <Image className="logo-img" src="/logo.png" alt="The Tech Marketer" width={437} height={114} priority />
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
              ) : <li key={it.label}><NavLink item={it} /></li>)}
            </ul>
          </nav>

          <ThemeToggle />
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
            ) : <li key={it.label}><NavLink item={it} /></li>)}
          </ul>
        </nav>
      </div>
    </header>
  );
}
