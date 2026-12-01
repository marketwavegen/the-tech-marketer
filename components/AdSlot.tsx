// Reserved-height advertisement box. Renders NOTHING unless ads are switched on, so production shows no empty boxes.
// HOW TO ENABLE: set NEXT_PUBLIC_ADS_ENABLED=1 in the environment BEFORE `next build` (NEXT_PUBLIC_* values are inlined
// at build time, a restart is not enough). Then put the ad-network script/tag inside the <div className="ad-slot-inner">
// below (keyed by `slot`). No ad-network code lives here on purpose.
import "@/app/styles/article.css";

export type AdSlotName = "in-content" | "after-body" | "rail";

export default function AdSlot({ slot }: { slot: AdSlotName }) {
  if (process.env.NEXT_PUBLIC_ADS_ENABLED !== "1") return null;
  return (
    <aside className={`ad-slot ad-${slot}`} aria-label="Advertisement" data-ad-slot={slot}>
      <span className="ad-label">Advertisement</span>
      <div className="ad-slot-inner" />
    </aside>
  );
}
