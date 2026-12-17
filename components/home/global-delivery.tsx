import { getLocale } from "@/lib/i18n-server";
import { DeliveryMap } from "./delivery-map";
import type { home } from "@/content/site";

type GlobalDeliveryData = typeof home.globalDelivery;

const ICONS: Record<string, React.ReactNode> = {
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9Z" /></>,
  people: <><circle cx="12" cy="7.5" r="2.5" /><path d="M7.5 18a4.5 4.5 0 0 1 9 0" /><circle cx="5.5" cy="10" r="2" /><path d="M2.5 18a3.5 3.5 0 0 1 4-3.3" /><circle cx="18.5" cy="10" r="2" /><path d="M17.5 14.7a3.5 3.5 0 0 1 4 3.3" /></>,
  shield: <><path d="M12 3 4.5 6v6c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></>,
};

const DELIVERY_CARD_META: Record<string, { photo: string; focalPoint: string; en: string; ar: string }> = {
  globe: { photo: "global-delivery-routes", focalPoint: "50% 28%", en: "Onshore & Offshore", ar: "محلي ودولي" },
  people: { photo: "distributed-teams-workspace", focalPoint: "50% 64%", en: "Unified Practice", ar: "ممارسة موحدة" },
  shield: { photo: "enterprise-support-ops", focalPoint: "50% 38%", en: "24/7 Operations", ar: "عمليات 24/7" },
};

export async function GlobalDelivery({ data }: { data: GlobalDeliveryData }) {
  const ar = (await getLocale()) === "ar";
  return (
    <section aria-labelledby="global-delivery-title" className="home-delivery">
      <div className="home-delivery-layout">
        <div className="delivery-intro">
          <p className="sig-eyebrow">{data.eyebrow}</p>
          <h2 id="global-delivery-title" className="mt-3 text-[clamp(1.9rem,3.2vw,2.65rem)] font-semibold leading-tight tracking-tight text-[#F8FAFC]">
            {data.titleWhite} <span className="sig-h1-accent block">{data.titleAccent}</span>
          </h2>
          <p className="mt-4 max-w-[50ch] text-[rgb(226_232_240/0.82)]">{data.lead}</p>
        </div>
        <DeliveryMap arabic={ar} />
        <ul className="delivery-points">
          {data.points.map((p) => {
            const meta = DELIVERY_CARD_META[p.icon] ?? DELIVERY_CARD_META.globe;
            return (
              <li key={p.title} className="delivery-card sig-glass-card" data-tilt="card" data-tilt-flat="">
                <span className="delivery-card-shine sig-card-shine" aria-hidden="true" />
                <div className="delivery-card-media" aria-hidden="true">
                  <picture>
                    <img
                      src={`/images/home-delivery/${meta.photo}.webp`}
                      width={1024}
                      height={576}
                      sizes="(max-width: 900px) 92vw, 28vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: meta.focalPoint }}
                    />
                  </picture>
                </div>
                <span className="delivery-chip">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    {ICONS[p.icon]}
                  </svg>
                  <span>{ar ? meta.ar : meta.en}</span>
                </span>
                <div className="delivery-card-body">
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
