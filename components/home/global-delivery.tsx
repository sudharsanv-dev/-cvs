import type { home } from "@/content/site";

type GlobalDeliveryData = typeof home.globalDelivery;

const ICONS: Record<string, React.ReactNode> = {
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9Z" /></>,
  people: <><circle cx="12" cy="7.5" r="2.5" /><path d="M7.5 18a4.5 4.5 0 0 1 9 0" /><circle cx="5.5" cy="10" r="2" /><path d="M2.5 18a3.5 3.5 0 0 1 4-3.3" /><circle cx="18.5" cy="10" r="2" /><path d="M17.5 14.7a3.5 3.5 0 0 1 4 3.3" /></>,
  shield: <><path d="M12 3 4.5 6v6c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></>,
};

export function GlobalDelivery({ data }: { data: GlobalDeliveryData }) {
  return (
    <section aria-labelledby="global-delivery-title" className="home-delivery">
      <div className="home-delivery-layout">
        <div className="delivery-art" data-tilt="scene">
          <img src="/images/homepage/globe.webp" width="503" height="258" loading="lazy" alt="" />
        </div>
        <div>
          <p className="sig-eyebrow">{data.eyebrow}</p>
          <h2 id="global-delivery-title" className="mt-3 text-[clamp(1.9rem,3.4vw,2.6rem)] font-semibold leading-tight tracking-tight text-[#EAF2FF]">
            {data.titleWhite} <span className="sig-h1-accent block">{data.titleAccent}</span>
          </h2>
          <p className="mt-4 max-w-[52ch] text-[rgb(234_242_255/0.82)]">{data.lead}</p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-0">
            {data.points.map((p, i) => (
              <li key={p.title} className={i > 0 ? "sm:border-s sm:border-[rgb(86_170_255/0.2)] sm:ps-5" : "sm:pe-5"}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-7 text-[#56B8FF]">
                  {ICONS[p.icon]}
                </svg>
                <h3 className="mt-3 font-semibold text-[#EAF2FF]">{p.title}</h3>
                <p className="mt-1 text-sm text-[rgb(234_242_255/0.72)]">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
