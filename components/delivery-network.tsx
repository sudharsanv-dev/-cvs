import type { SiteContent } from "@/content";
export function DeliveryNetwork({ offices, why, ar }: { offices: SiteContent["offices"]; why: SiteContent["home"]["why"]; ar: boolean }) {
  return <section className="delivery-network" aria-label={why.title}>
    <div className="network-map">
      <svg viewBox="0 0 500 295" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <defs><pattern id="land-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.35" fill="#68889e" /></pattern></defs>
        <g fill="url(#land-dots)">
          <path d="m15 52 32-22 40-4 27 10 16-8 35 5 10 18-16 10-12 27-18 13-9 20-17-9-12 9-18-17-7-19-29-13-10-17zM121 124l25 3 24 18 15 15-14 29-12 7-5 25-18 28-9-36 2-29-12-25zM150 15l38-9 11 8-12 22-21 6z" />
          <path d="m214 72 21-15 0-16 13-12 10 10-9 16 15 7 27-13 16 8 9 16-18 11-25-3-10 13-18-9-15 5-17-4zM217 96l28-9 22 7 14 18 20 3-5 17-16 15-4 25-15 22-11-4-7-32-12-12-19-5-9-22z" />
          <path d="m264 56 23-22 34 1 20-13 51 3 48 11 29 10 16 11-27 15-5 20-19 9-8 18-24-5-5 26-12-3-13-22-13 5-12 25-10-13-5-26-24-12-9 8-17-9-5-20zM370 150l21 3 16 11-22-4zM409 179l19-15 24 5 12 18-7 18-22-5-19 5-10-10z"/>
        </g>
        <g fill="none" stroke="#72ddeb" strokeWidth="1.7"><path d="M344 137 Q228 5 67 78M344 137 Q320 85 283 103M344 137 Q359 129 350 130"/></g>
        <g fill="#98f3f4">{[[67,78],[283,103],[344,137],[350,130]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.6"/>)}</g>
      </svg>
      <div className="map-key"><span>{ar ? "الولايات المتحدة" : "USA"}</span><span>{ar ? "الشرق الأوسط" : "Middle East"}</span><strong>{offices.map(o=>o.city).join(" · ")}</strong></div>
    </div>
    <div className="delivery-points">{why.pillars.map(p=><article key={p.title}><h2>{p.title}</h2><p>{p.text}</p></article>)}</div>
  </section>;
}
