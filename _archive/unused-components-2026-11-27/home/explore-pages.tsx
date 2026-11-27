import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";

interface PageLinkCard {
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  cta: string;
}

const PAGE_CARDS: readonly PageLinkCard[] = [
  {
    href: "/services",
    eyebrow: "Capabilities",
    title: "Oracle Cloud Expertise",
    description:
      "Explore Core HR, Global Payroll, Time & Absence, Recruiting, Redwood UI, and HDL/BI reporting services.",
    cta: "View Services",
  },
  {
    href: "/industries",
    eyebrow: "Sectors",
    title: "Global Industries",
    description:
      "Discover tailored Oracle Fusion HCM deployments across real estate, oil & gas, healthcare, and logistics.",
    cta: "Explore Industries",
  },
  {
    href: "/insights",
    eyebrow: "Perspectives",
    title: "Latest Insights",
    description:
      "Read architecture roadmaps on HRMS migration, Redwood UI modernization, and maximizing HCM ROI.",
    cta: "Read Insights",
  },
  {
    href: "/about",
    eyebrow: "Company & Team",
    title: "About & Leadership",
    description:
      "Meet the architects behind our global delivery model across Madurai HQ and Chennai delivery centers.",
    cta: "Meet Our Team",
  },
];

/**
 * Multi-page directory on Home: directs visitors to dedicated routes
 * (/services, /industries, /insights, /about) instead of single-page scrolling.
 */
export function ExplorePages() {
  return (
    <section
      aria-labelledby="explore-pages-title"
      className="relative overflow-hidden bg-linear-to-b from-[#080e1d] via-[#050c1b] to-[#080e1d] py-16 md:py-24"
    >
      <div className="site-container relative z-10">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center rounded-full border border-sky-400/25 bg-sky-400/[0.06] px-4 py-1 text-[11px] font-semibold tracking-[0.2em] text-sky-300/85 uppercase backdrop-blur-md">
            Explore Cloud Vantage
          </div>
          <h2
            id="explore-pages-title"
            className="mt-3 text-3xl font-bold tracking-tight text-white/95 sm:text-4xl lg:text-[2.6rem]"
          >
            Built for Every Stage of{" "}
            <span className="text-sky-300/85">Enterprise HCM</span>
          </h2>
          <p className="mx-auto mt-3 max-w-[52ch] text-base text-white/65 md:text-lg">
            Navigate directly to our dedicated practice areas, industry solutions, insights, and leadership team.
          </p>
        </div>

        <Reveal
          stagger={0.08}
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {PAGE_CARDS.map((card) => (
            <div key={card.href} data-reveal-item className="h-full">
              <Link
                href={card.href}
                className="group relative flex h-full flex-col justify-between rounded-3xl border border-white/12 bg-linear-to-b from-[#0b1b3a]/85 to-[#060f23]/95 p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/50 hover:shadow-[0_18px_40px_-16px_rgba(56,189,248,0.4)]"
              >
                <div>
                  <span className="text-[11px] font-semibold tracking-[0.18em] text-sky-300/85 uppercase">
                    {card.eyebrow}
                  </span>
                  <h3 className="mt-3 text-xl font-bold tracking-tight text-white/95">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {card.description}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 transition-colors group-hover:text-white">
                  <span>{card.cta}</span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
