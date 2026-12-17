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
          return (
            <Link key={card.slug} href={`/services/${card.slug}`} className="home-service sig-glass-card" data-tilt="card">
              <span className="home-service-shine sig-card-shine" aria-hidden="true" />
              <div className="service-card-media" aria-hidden="true">
                <picture>
                  <source srcSet={`/images/explore/${photo}.avif`} type="image/avif" />
                  <img
                    src={`/images/explore/${photo}.webp`}
                    width={960}
                    height={600}
                    alt=""
                    loading={i < 2 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </picture>
              </div>
              <div className="service-body">
                <h3>{card.title}</h3>
                <p>{card.summary}</p>
                <span className="service-card-foot">
                  <span className="service-pill">
                    <span>{explore}</span>
                    <span aria-hidden="true" className="service-pill-arrow rtl:-scale-x-100">→</span>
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
