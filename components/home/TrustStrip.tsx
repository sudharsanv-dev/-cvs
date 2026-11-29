import { CountUp } from "@/components/motion/count-up";
import type { home } from "@/content/site";

type TrustStripData = typeof home.trustStrip;

function StatIcon({ name }: { name: string }) {
  switch (name) {
    case "rocket":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
          <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
          <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
        </svg>
      );
    case "people":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <circle cx="12" cy="7.5" r="2.5" />
          <path d="M7.5 18a4.5 4.5 0 0 1 9 0" />
          <circle cx="5.5" cy="10" r="2" />
          <path d="M2.5 18a3.5 3.5 0 0 1 4-3.3" />
          <circle cx="18.5" cy="10" r="2" />
          <path d="M17.5 14.7a3.5 3.5 0 0 1 4 3.3" />
        </svg>
      );
    case "globe":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9Z" />
        </svg>
      );
    case "calendar":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
          <path d="M8 2.5v4M16 2.5v4M3.5 9.5h17M8 13h2M12 13h2M16 13h.5M8 16.5h2M12 16.5h2" />
        </svg>
      );
    case "layers":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
          <path d="m3 12 9 4.5 9-4.5" />
          <path d="m3 16.5 9 4.5 9-4.5" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
          <path d="M12 2.5 14.6 5l3.6-.3.9 3.5 3 1.9-1.9 3 .3 3.6-3.5.9L14.6 21 12 19.2 9.4 21l-2.4-2.8-3.5-.9.3-3.6-1.9-3 3-1.9.9-3.5 3.6.3L12 2.5Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
}

/**
 * Section 4: Wide glass Trust Strip band (`id="hero-stats"`) with title and 4 verified-format KPI stats.
 */
export function TrustStrip({ data }: { data: TrustStripData }) {
  return (
    <section aria-labelledby="trust-strip-heading" className="site-container pb-6">
      <div
        id="hero-stats"
        className="sig-trust-band reveal-group flex flex-col gap-6 px-6 py-5 xl:flex-row xl:items-center xl:justify-between xl:px-8"
      >
        <div className="shrink-0 xl:max-w-[26ch]">
          <h2
            id="trust-strip-heading"
            className="text-lg font-semibold leading-snug text-[#EAF2FF] sm:text-xl"
          >
            {data.title}
          </h2>
        </div>

        <span
          aria-hidden="true"
          className="hidden h-14 w-px shrink-0 bg-[rgb(86_170_255/0.25)] xl:block"
        />

        {/* One column under 360px and 2×2 below 1280px, so long single words ("Implementations") never clip. */}
        <ul className="grid flex-1 grid-cols-2 gap-x-4 gap-y-5 max-[359px]:grid-cols-1 xl:grid-cols-4 xl:gap-0">
          {data.stats.map((stat, idx) => (
            <li
              key={stat.label}
              data-reveal-item
              className={`flex items-center gap-3.5 [&>svg]:shrink-0 ${
                idx > 0 ? "xl:border-s xl:border-[rgb(86_170_255/0.2)] xl:ps-6" : ""
              }`}
            >
              <StatIcon name={stat.icon} />
              <div className="flex min-w-0 flex-col-reverse">
                {/* Labels wrap (never truncate) so each number stays readable next to its own metric. */}
                <p className="text-pretty leading-snug text-xs font-medium text-[rgb(234_242_255/0.78)] sm:text-[0.8125rem]">
                  {stat.label}
                </p>
                <p className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[1.75rem]">
                  <CountUp value={stat.value} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default TrustStrip;
