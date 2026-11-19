import { Landing } from "@/lib/landings";
import LeadForm from "./LeadForm";

export default function LandingPage({ l }: { l: Landing }) {
  return (
    <div className="lp">
      <section>
        <h1>{l.title}</h1>
        {l.intro.map((t, i) => <p key={i}>{t}</p>)}
      </section>
      <LeadForm landing={l.slug} options={l.supportOptions} button={l.submitLabel} thanks={l.thankYou} title={l.formTitle} intro={l.formIntro} />
    </div>
  );
}
