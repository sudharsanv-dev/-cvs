import { CountUp } from "@/components/motion/count-up";
import { SigIcon } from "@/components/sig-icon";

type Stat = { icon: string; value: string; label: string };

/** Case studies hero: copy and stats on the left, convergence sculpture art drifting and shining on the right. */
export function CaseHero({ eyebrow, titleWhite, titleJoin, titleAccent, lead, statsLabel, stats }: {
  eyebrow: string; titleWhite: string; titleJoin: string; titleAccent: string; lead: string; statsLabel: string; stats: readonly Stat[];
}) {
  return (
    <section className="cs-hero" data-tilt="hero" aria-labelledby="cs-title">
      <div className="cs-hero-art" aria-hidden="true">
        <div className="cs-hero-drift">
          <div className="cs-hero-stage">
            <img src="/images/case-studies/case-studies-hero-convergence.webp" width="1774" height="887" alt="" fetchPriority="high" decoding="sync" />
            <span className="cs-hero-glint" />
            <span className="cs-hero-flare" />
          </div>
        </div>
      </div>
      <div className="cs-hero-copy">
        <p className="cs-eyebrow">{eyebrow}</p>
        <h1 id="cs-title">
          {titleWhite} <span className="cs-title-line">{titleJoin} <span className="sig-h1-accent">{titleAccent}</span></span>
        </h1>
        <p className="cs-lead">{lead}</p>
        <ul className="cs-stats" aria-label={statsLabel}>
          {stats.map((s) => (
            <li key={s.label}>
              <SigIcon name={s.icon} className="cs-stat-icon" />
              <p>
                <strong><CountUp value={s.value} /></strong>
                <span>{s.label}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
