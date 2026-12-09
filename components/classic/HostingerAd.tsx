// HANDOFF (2026-12-09): The old site's Hostinger referral ads, same images, link and labels (Foxiz "ad image" widgets).
// Images are files in WordPress uploads; the proxy serves /wp-content/ from WordPress on the same address.
/* eslint-disable @next/next/no-img-element */
export const HOSTINGER_URL = "https://www.hostinger.com/in/referral?REFERRALCODE=1MARKETWAVE99";

export default function HostingerAd({ variant }: { variant: "box" | "wide" }) {
  const box = variant === "box";
  return (
    <aside className={`c-ad c-ad-${variant}`} aria-label={box ? "Advertisement" : "Sponsored"}>
      <span className="c-ad-label">{box ? "- Advertisement -" : "- Sponsored -"}</span>
      <a href={HOSTINGER_URL} target="_blank" rel="sponsored nofollow noopener">
        <img
          src={box ? "/wp-content/uploads/2025/12/hostinger-Sponsored-banner.png" : "/wp-content/uploads/2025/12/hostinger-Refreal.png"}
          alt="Hostinger web hosting offer"
          width={box ? 400 : 1274}
          height={box ? 267 : 158}
          loading="lazy"
          decoding="async"
        />
      </a>
    </aside>
  );
}
