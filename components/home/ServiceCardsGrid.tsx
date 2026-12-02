import Link from "@/components/localized-link";
import type { home } from "@/content/site";

type CardsData = typeof home.serviceCards;

function CardIcon({ name }: { name: string }) {
  switch (name) {
    case "people":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <circle cx="12" cy="7" r="2.5" />
          <path d="M7.5 18a4.5 4.5 0 0 1 9 0" />
          <circle cx="5.5" cy="9.5" r="2" />
          <path d="M2.5 18a3.5 3.5 0 0 1 4-3.3" />
          <circle cx="18.5" cy="9.5" r="2" />
          <path d="M17.5 14.7a3.5 3.5 0 0 1 4 3.3" />
        </svg>
      );
    case "calendar":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
          <path d="M8 2.5v4M16 2.5v4M3.5 9.5h17" />
          <circle cx="12" cy="14" r="2" />
          <path d="M9.5 18.5c.7-1.1 1.6-1.5 2.5-1.5s1.8.4 2.5 1.5" />
        </svg>
      );
    case "coins":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" />
          <path d="M5.5 6.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4" />
          <path d="M5.5 10.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4" />
          <path d="M5.5 14.5v3c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-3" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <path d="M4 20h16" />
          <rect x="6" y="13" width="3" height="7" rx="0.8" />
          <rect x="11" y="9" width="3" height="11" rx="0.8" />
          <rect x="16" y="5" width="3" height="15" rx="0.8" />
        </svg>
      );
  }
}

const artwork: Record<string, string> = {
  panels: "hr", cubes: "talent", coins: "payroll", bars: "reporting",
};

export function ServiceCardsGrid({ data }: { data: CardsData }) {
  return (
    <section id="service-cards" aria-labelledby="service-cards-heading" className="home-services">
      {/* The existing section title, now shown (it was screen-reader only). No new copy. */}
      <h2 id="service-cards-heading" className="home-section-title">{data.sectionTitle}</h2>
      <div className="home-service-grid">
        {data.cards.map(card => (
          <Link key={card.slug} href={`/services/${card.slug}`} className="home-service sig-glass-card" data-tilt="card">
            <div className="service-stage" aria-hidden="true">
              <img className="service-art" src={`/images/homepage/${artwork[card.miniature]}.webp`} alt="" loading="lazy" decoding="async" />
            </div>
            <div className="service-head">
              <span className="service-symbol"><CardIcon name={card.icon} /></span>
              <h3>{card.title}</h3>
            </div>
            <p>{card.summary}</p>
            <span className="service-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
export default ServiceCardsGrid;
