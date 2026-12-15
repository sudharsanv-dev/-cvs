import Link from "@/components/localized-link";
import { SigIcon } from "@/components/sig-icon";
import { getLocale } from "@/lib/i18n-server";
import type { home } from "@/content/site";

type CardsData = typeof home.serviceCards;

const CARD_PHOTO: Record<string, string> = {
  "core-hr": "core-hr",
  talent: "talent",
  payroll: "payroll",
  integrations: "reporting",
};

const CHIP_LABEL: Record<string, { en: string; ar: string }> = {
  "core-hr": { en: "Core HR", ar: "الموارد البشرية" },
  talent: { en: "Talent · ORC", ar: "المواهب (ORC)" },
  payroll: { en: "Payroll", ar: "الرواتب" },
  integrations: { en: "HDL & BI", ar: "HDL و BI" },
};

export async function ServiceCardsGrid({ data }: { data: CardsData }) {
  const ar = (await getLocale()) === "ar";
  const explore = ar ? "استكشف الخدمة" : "Explore service";
  const eyebrow = ar ? "القدرات المؤسسية" : "Enterprise Capabilities";
  return (
    <section id="service-cards" aria-labelledby="service-cards-heading" className="home-services">
      <p className="sig-eyebrow">{eyebrow}</p>
      <h2 id="service-cards-heading" className="home-section-title">{data.sectionTitle}</h2>
      <div className="home-service-grid">
        {data.cards.map((card, i) => {
          const photo = CARD_PHOTO[card.slug] ?? "core-hr";
          const chip = CHIP_LABEL[card.slug];
          const chipText = chip ? (ar ? chip.ar : chip.en) : card.title;
          return (
            <Link key={card.slug} href={`/services/${card.slug}`} className="home-service sig-glass-card" data-tilt="card">
              <div className="service-card-media" aria-hidden="true">
                <picture>
                  <source srcSet={`/images/home-cards/${photo}.avif`} type="image/avif" />
                  <img
                    src={`/images/home-cards/${photo}.webp`}
                    width={640}
                    height={210}
                    alt=""
                    loading={i < 2 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </picture>
              </div>
              <span className="service-chip">
                <SigIcon name={card.icon} />
                <span>{chipText}</span>
              </span>
              <div className="service-body">
                <h3>{card.title}</h3>
                <p>{card.summary}</p>
                <span className="service-card-foot">
                  <span className="service-pill">
                    <span>{explore}</span>
                    <span aria-hidden="true" className="service-pill-arrow rtl:-scale-x-100">↗</span>
                  </span>
                  <span className="service-card-go" aria-hidden="true">
                    <svg className="service-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
export default ServiceCardsGrid;
