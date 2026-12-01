"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import "@/app/styles/consent.css";
import {
  ACCEPT_ALL, REJECT_NON_ESSENTIAL, CONSENT_COOKIE, CONSENT_OPEN_EVENT, CONSENT_STORAGE_KEY,
  buildConsentUpdate, cookieString, parseConsent, readCookie, serialiseConsent, type Choice,
} from "@/lib/consent";

type Gtag = (...a: unknown[]) => void;

function load(): Choice | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(CONSENT_STORAGE_KEY); } catch {}
  let s = parseConsent(raw);
  if (!s) s = parseConsent(readCookie(document.cookie, CONSENT_COOKIE));
  return s ? { analytics: s.analytics, advertising: s.advertising } : null;
}

export default function ConsentBar() {
  const [open, setOpen] = useState(false);
  const [manage, setManage] = useState(false);
  const [choice, setChoice] = useState<Choice>(REJECT_NON_ESSENTIAL);
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = load();
    if (saved) setChoice(saved); else setOpen(true);
    const reopen = () => { setChoice(load() ?? REJECT_NON_ESSENTIAL); setManage(false); setOpen(true); };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  useEffect(() => { if (open) ref.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }, [open, manage]);

  const save = useCallback((c: Choice) => {
    const now = Date.now();
    try { localStorage.setItem(CONSENT_STORAGE_KEY, serialiseConsent(c, now)); } catch {}
    document.cookie = cookieString(c, now);
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    if (g) g("consent", "update", buildConsentUpdate(c));
    setChoice(c); setOpen(false);
  }, []);

  if (!open) return null;
  return (
    <div className="cb" role="dialog" aria-modal="false" aria-labelledby={titleId} ref={ref}
      onKeyDown={(e) => { if (e.key === "Escape" && load()) setOpen(false); }}>
      <div className="cb-in">
        <div>
          <h2 id={titleId}>Your cookie choices</h2>
          <p>We use necessary cookies to run the site. With your permission we also use analytics and advertising cookies. You can change this at any time from Cookie settings in the footer. <a href="/privacy-policy/">Privacy policy</a></p>
        </div>
        <div className="cb-actions">
          <button type="button" className="btn" onClick={() => save(ACCEPT_ALL)}>Accept all</button>
          <button type="button" className="btn btn-outline" onClick={() => save(REJECT_NON_ESSENTIAL)}>Reject non-essential</button>
          <button type="button" className="btn btn-outline" aria-expanded={manage} onClick={() => setManage((m) => !m)}>Manage choices</button>
        </div>
        {manage && (
          <div className="cb-panel">
            <label className="cb-row"><div><strong>Necessary</strong><span>Always on. Needed for the site to work and to remember this choice.</span></div><input type="checkbox" checked disabled aria-label="Necessary cookies, always on" /></label>
            <label className="cb-row"><div><strong>Analytics</strong><span>Helps us understand which pages are read.</span></div><input type="checkbox" checked={choice.analytics} onChange={(e) => setChoice({ ...choice, analytics: e.target.checked })} /></label>
            <label className="cb-row"><div><strong>Advertising</strong><span>Used to show and measure ads.</span></div><input type="checkbox" checked={choice.advertising} onChange={(e) => setChoice({ ...choice, advertising: e.target.checked })} /></label>
            <div className="cb-actions"><button type="button" className="btn" onClick={() => save(choice)}>Save choices</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CookieSettingsButton() {
  return <button type="button" className="ftr-link" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>Cookie settings</button>;
}
