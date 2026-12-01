// Disclosure label for sponsored white papers (FTC / Google). Flat, neutral colours, readable on light and dark.
import "@/app/styles/whitepapers.css";

export default function SponsoredTag({ sponsor }: { sponsor?: string | null }) {
  return (
    <div className="sp-bar">
      <span className="sp-tag">Sponsored</span>
      {sponsor ? <span className="sp-by">Provided by {sponsor}</span> : null}
    </div>
  );
}
