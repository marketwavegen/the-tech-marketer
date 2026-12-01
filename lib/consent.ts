// Pure consent helpers (no React, no DOM) so they can be tested in plain node.
export const CONSENT_COOKIE = "ttm_consent";
export const CONSENT_STORAGE_KEY = "ttm_consent";
export const CONSENT_OPEN_EVENT = "ttm-consent-open";
export const CONSENT_MAX_AGE_DAYS = 365;
export const CONSENT_VERSION = 1;

export type Choice = { analytics: boolean; advertising: boolean };
export type Saved = Choice & { v: number; t: number };
export type ConsentState = "granted" | "denied";
export type ConsentUpdate = {
  ad_storage: ConsentState; ad_user_data: ConsentState; ad_personalization: ConsentState; analytics_storage: ConsentState;
};

export const ACCEPT_ALL: Choice = { analytics: true, advertising: true };
export const REJECT_NON_ESSENTIAL: Choice = { analytics: false, advertising: false };

export function serialiseConsent(c: Choice, now: number = Date.now()): string {
  const s: Saved = { v: CONSENT_VERSION, analytics: !!c.analytics, advertising: !!c.advertising, t: now };
  return JSON.stringify(s);
}

/** Returns the saved choice, or null when missing, malformed, wrong version or older than 12 months. */
export function parseConsent(raw: string | null | undefined, now: number = Date.now()): Saved | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== "object" || o.v !== CONSENT_VERSION) return null;
    if (typeof o.analytics !== "boolean" || typeof o.advertising !== "boolean" || typeof o.t !== "number") return null;
    if (now - o.t > CONSENT_MAX_AGE_DAYS * 86400000 || o.t > now + 86400000) return null;
    return o as Saved;
  } catch { return null; }
}

export function buildConsentUpdate(c: Choice): ConsentUpdate {
  const ad: ConsentState = c.advertising ? "granted" : "denied";
  return { ad_storage: ad, ad_user_data: ad, ad_personalization: ad, analytics_storage: c.analytics ? "granted" : "denied" };
}

export function cookieString(c: Choice, now: number = Date.now()): string {
  return `${CONSENT_COOKIE}=${encodeURIComponent(serialiseConsent(c, now))}; Max-Age=${CONSENT_MAX_AGE_DAYS * 86400}; Path=/; SameSite=Lax`;
}

export function readCookie(cookieHeader: string, name: string = CONSENT_COOKIE): string | null {
  for (const part of cookieHeader.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) { try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return null; } }
  }
  return null;
}
