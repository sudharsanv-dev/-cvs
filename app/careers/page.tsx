import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { CareerOpenings } from "@/components/career-openings";
import { HubButton } from "@/components/careers/hub-button";
import { OpeningsNotice } from "@/components/careers/openings-notice";
import { SectionLink } from "@/components/careers/section-link";
import { TiltScope } from "@/components/home/tilt-scope";
import { SigIcon } from "@/components/sig-icon";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { loadOpenings } from "@/lib/careers-openings";
import "./careers.css";

export async function generateMetadata(): Promise<Metadata> {
  const { careers, primaryNav, brand } = await getSite();
  return { title: primaryNav.find((n) => n.href === "/careers")?.label, description: metaDescription(careers.description, brand.positioning), alternates: await localeAlternates("/careers"), openGraph: openGraphFor(await getSite(), await getLocale(), "/careers") };
}

const PERK_ART_IMAGES: Record<string, string> = {
  globe: "/images/careers/perk-global-delivery.webp",
  layers: "/images/careers/perk-technical-growth.webp",
  panel: "/images/careers/perk-redwood-ui.webp",
};

/** Decorative 3D glass artwork inside each "Why join us" benefit card. */
function PerkArt({ kind }: { kind: string }) {
  const imageSrc = PERK_ART_IMAGES[kind];
  if (imageSrc) {
    return (
      <img
        className="car-art"
        src={imageSrc}
        width={640}
        height={480}
        alt=""
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <svg className="car-art car-art-loops" viewBox="0 0 320 240" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="perk-loop-glow" cx="50%" cy="52%" r="48%">
          <stop offset="0%" stopColor="#2563EB" stopOpacity=".24" />
          <stop offset="55%" stopColor="#0F2957" stopOpacity=".12" />
          <stop offset="100%" stopColor="#081321" stopOpacity="0" />
        </radialGradient>
        {/* Translucent dark cobalt glass body gradients matching cards 1-3 luminance */}
        <linearGradient id="perk-loop-body-a" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity=".62" />
          <stop offset="32%" stopColor="#173D7A" stopOpacity=".74" />
          <stop offset="68%" stopColor="#0B2046" stopOpacity=".86" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity=".52" />
        </linearGradient>
        <linearGradient id="perk-loop-body-b" x1="88%" y1="10%" x2="14%" y2="90%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity=".58" />
          <stop offset="34%" stopColor="#1D4ED8" stopOpacity=".66" />
          <stop offset="72%" stopColor="#0B1F42" stopOpacity=".86" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity=".46" />
        </linearGradient>
        {/* Crisp directional hairline specular rims fading gently into shadow */}
        <linearGradient id="perk-loop-rim-a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity=".72" />
          <stop offset="40%" stopColor="#60A5FA" stopOpacity=".28" />
          <stop offset="75%" stopColor="#1E3A8A" stopOpacity=".12" />
          <stop offset="100%" stopColor="#7DD3FC" stopOpacity=".42" />
        </linearGradient>
        <linearGradient id="perk-loop-rim-b" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity=".68" />
          <stop offset="38%" stopColor="#60A5FA" stopOpacity=".3" />
          <stop offset="74%" stopColor="#1E3A8A" stopOpacity=".14" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity=".28" />
        </linearGradient>
        <filter id="perk-loop-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="perk-loop-front-slice">
          <rect x="112" y="128" width="96" height="84" />
        </clipPath>
      </defs>
      <ellipse cx="160" cy="194" rx="92" ry="18" fill="url(#perk-loop-glow)" />
      <g transform="translate(0 2)">
        {/* Left cobalt glass loop: soft halo + 3D extruded sidewall + glass band + hairline rims */}
        <g transform="rotate(-7 132 124)">
          <rect x="80" y="72" width="104" height="104" rx="25" fill="none" stroke="#1D4ED8" strokeOpacity=".24" strokeWidth="22" filter="url(#perk-loop-soft)" />
          <rect x="84" y="76" width="104" height="104" rx="25" fill="none" stroke="#051329" strokeOpacity=".86" strokeWidth="16" />
          <rect x="80" y="72" width="104" height="104" rx="25" fill="none" stroke="url(#perk-loop-body-a)" strokeWidth="15.5" />
          <rect x="72.5" y="64.5" width="119" height="119" rx="31" fill="none" stroke="url(#perk-loop-rim-a)" strokeWidth="1.15" />
          <rect x="87.5" y="79.5" width="89" height="89" rx="19" fill="none" stroke="url(#perk-loop-rim-a)" strokeOpacity=".65" strokeWidth="1" />
        </g>
        {/* Right interlocking glass loop */}
        <g transform="rotate(7 188 112)">
          <rect x="136" y="60" width="104" height="104" rx="25" fill="none" stroke="#2563EB" strokeOpacity=".22" strokeWidth="22" filter="url(#perk-loop-soft)" />
          <rect x="140" y="64" width="104" height="104" rx="25" fill="none" stroke="#051329" strokeOpacity=".86" strokeWidth="16" />
          <rect x="136" y="60" width="104" height="104" rx="25" fill="none" stroke="url(#perk-loop-body-b)" strokeWidth="15.5" />
          <rect x="128.5" y="52.5" width="119" height="119" rx="31" fill="none" stroke="url(#perk-loop-rim-b)" strokeWidth="1.15" />
          <rect x="143.5" y="67.5" width="89" height="89" rx="19" fill="none" stroke="url(#perk-loop-rim-b)" strokeOpacity=".62" strokeWidth="1" />
        </g>
        {/* Bottom interlock weave: left loop passes cleanly over right loop with soft occlusion shadow */}
        <g clipPath="url(#perk-loop-front-slice)" transform="rotate(-7 132 124)">
          <rect x="80" y="72" width="104" height="104" rx="25" fill="none" stroke="#051124" strokeOpacity=".68" strokeWidth="21" />
          <rect x="80" y="72" width="104" height="104" rx="25" fill="none" stroke="url(#perk-loop-body-a)" strokeWidth="15.5" />
          <rect x="72.5" y="64.5" width="119" height="119" rx="31" fill="none" stroke="url(#perk-loop-rim-a)" strokeWidth="1.15" />
          <rect x="87.5" y="79.5" width="89" height="89" rx="19" fill="none" stroke="url(#perk-loop-rim-a)" strokeOpacity=".65" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}

/** Careers (approved Signature Blue mockup, 2026-11-28). Roles and the apply form: content/site.ts `careers`. */
export default async function CareersPage() {
  const { brand, careers, careersPage: page, offices, contactPage } = await getSite();
  // Openings come from the admin panel; only roles the API confirms as active get an Apply button.
  const openings = await loadOpenings(await getLocale());
  const mailto = `mailto:${brand.email}?subject=${encodeURIComponent(careers.emailSubject)}`;

  return (
    <TiltScope className="sig-page car-page">
      <svg className="car-waves" aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none">
        <path d="M-50 300C260 230 520 330 820 290S1380 200 1680 250" />
        <path d="M-50 330C300 260 560 360 860 320S1400 230 1680 280" />
      </svg>

      <section className="car-hero" data-tilt="hero" aria-labelledby="car-title">
        <div className="car-hero-copy">
          <p className="car-eyebrow">{page.eyebrow}</p>
          <h1 id="car-title">{page.titleWhite} <span className="sig-h1-accent">{page.titleAccent}</span></h1>
          <p className="car-lead">{page.lead}</p>
          <div className="car-hero-actions">
            <a href="#open-positions" className="car-cta">{page.exploreCta}<span aria-hidden="true" className="car-cta-arrow">→</span></a>
            <SectionLink targetId="why-join" focusId="car-why-title" className="car-life">
              <span className="car-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg></span>
              {page.lifeCta}
            </SectionLink>
          </div>
        </div>
        <div className="car-hero-art" aria-hidden="true">
          <div className="car-globe-float">
            <div className="car-globe-stage">
              <img src="/images/careers/hero-breakthrough.webp" width="1024" height="512" alt="" fetchPriority="high" decoding="async" />
            </div>
          </div>
        </div>
        <aside className="car-hubs" aria-labelledby="car-hubs-title">
          <h2 id="car-hubs-title">{page.hubsTitle}</h2>
          <ul>
            {offices.map((o) => (
              <li key={o.city}><HubButton city={o.city} label={o.label} action={(openings.status === "live" ? page.hubAction : page.availability.hubAction).replace("{city}", o.city)} /></li>
            ))}
          </ul>
        </aside>
      </section>

      <section id="why-join" className="car-band car-why" aria-labelledby="car-why-title">
        <div className="car-band-head">
          <p className="car-eyebrow car-eyebrow-line">{page.whyEyebrow}</p>
          <h2 id="car-why-title" tabIndex={-1}>{page.whyTitle} <span className="sig-h1-accent">{page.whyAccent}</span></h2>
        </div>
        <ul className="car-perks">
          {page.perks.map((p) => (
            <li key={p.title} className="car-perk" data-tilt="card">
              <div className="car-perk-copy">
                <SigIcon name={p.icon} className="car-perk-icon" />
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
              <div className="car-perk-media" aria-hidden="true">
                <PerkArt kind={p.art} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="open-positions" className="car-band car-open" aria-labelledby="car-roles-title">
        <div className="car-band-head">
          <p className="car-eyebrow car-eyebrow-line">{page.rolesEyebrow}</p>
          <h2 id="car-roles-title" tabIndex={-1}>{page.rolesTitleStart} <span className="sig-h1-accent">{page.rolesAccent}</span> {page.rolesTitleEnd}</h2>
          <p className="car-band-lead">{page.rolesLead}</p>
        </div>
        <div className="car-open-body">
          {openings.status === "live" ? <CareerOpenings jobs={openings.openings} search={page.search} all={page.allRoles} empty={page.empty} results={page.results} resultsFor={page.resultsFor}
            apply={careers.applyCta} categories={page.categories} icons={page.roleIcons} locationLabel={page.locationLabel}
            typeLabel={page.typeLabel} filtersLabel={page.rolesEyebrow} cityLabel={page.cityLabel} removeFilter={page.removeFilter} clearFilters={page.clearFilters} applyStrings={careers.apply} privacyNoticeVersion={contactPage.privacyNoticeVersion} />
            : <OpeningsNotice state={openings.status} strings={page.availability[openings.status]} cta={page.availability.cta} mailto={mailto} retryLabel={page.availability.retry} checkingLabel={page.availability.checking} />}
        </div>
      </section>

      <section className="car-band car-journey" aria-labelledby="car-journey-title">
        <div className="car-band-head">
          <p className="car-eyebrow car-eyebrow-line">{page.journeyEyebrow}</p>
          <h2 id="car-journey-title">{page.journeyTitle} <span className="sig-h1-accent">{page.journeyAccent}</span></h2>
          <p className="car-band-lead">{page.journeyLead}</p>
        </div>
        <ol className="car-steps">
          {page.steps.map((s, i) => (
            <li key={s.title} className="car-step">
              <span className="car-step-icon"><SigIcon name={s.icon} /></span>
              <h3><span>{i + 1}.</span> {s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="car-ask" aria-labelledby="car-ask-title">
        <SigIcon name="chat" className="car-ask-icon" />
        <div className="car-ask-copy">
          <h2 id="car-ask-title">{page.ask.title}</h2>
          <p>{page.ask.text}</p>
        </div>
        <ul className="car-ask-contacts">
          {/* The address is shown as text; the button below is the one email action (navigation audit, fix B). */}
          <li><SigIcon name="mail" /><span className="sr-only">{page.ask.emailLabel}: </span><span dir="ltr">{brand.email}</span></li>
          <li><SigIcon name="phone" /><span className="sr-only">{page.ask.phoneLabel}: </span><a href={brand.phoneHref} dir="ltr">{brand.phone}</a></li>
          <li><SigIcon name="clock" /><span className="sr-only">{page.ask.hoursLabel}: </span>{page.ask.hours}</li>
        </ul>
        <a href={mailto} className="car-cta">{page.ask.cta}<span aria-hidden="true" className="car-cta-arrow">→</span></a>
      </section>
    </TiltScope>
  );
}
