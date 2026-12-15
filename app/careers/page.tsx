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

/** Decorative 3D-ish art in the corner of each "Why join us" card (SVG, animated in careers.css). */
function PerkArt({ kind }: { kind: string }) {
  switch (kind) {
    case "globe":
      return <svg className="car-art car-art-globe" viewBox="0 0 120 120" aria-hidden="true" fill="none">
        <circle cx="60" cy="60" r="46" />
        <ellipse className="m1" cx="60" cy="60" rx="46" ry="46" /><ellipse className="m2" cx="60" cy="60" rx="46" ry="46" /><ellipse className="m3" cx="60" cy="60" rx="46" ry="46" />
        <path d="M14 60h92M20 38h80M20 82h80" />
      </svg>;
    case "layers":
      return <svg className="car-art car-art-layers" viewBox="0 0 120 120" aria-hidden="true" fill="none">
        <path className="l3" d="m60 74 44 18-44 18-44-18Z" /><path className="l2" d="m60 52 44 18-44 18-44-18Z" /><path className="l1" d="m60 30 44 18-44 18-44-18Z" />
      </svg>;
    case "panel":
      return <svg className="car-art car-art-panel" viewBox="0 0 120 120" aria-hidden="true" fill="none">
        <defs><linearGradient id="car-panel-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7cc8ff" stopOpacity=".55" /><stop offset="1" stopColor="#0a4fa8" stopOpacity=".15" /></linearGradient></defs>
        <g className="car-art-sway"><path className="p2" d="M34 26 104 14v78l-70 12Z" /><path className="p1" d="M22 34 92 22v78l-70 12Z" fill="url(#car-panel-g)" /></g>
      </svg>;
    default:
      return <svg className="car-art car-art-wave" viewBox="0 0 160 70" aria-hidden="true" fill="none">
        <path className="w1" d="M4 60C40 58 60 14 96 14s48 30 60 34" /><path className="w2" d="M4 66C44 64 66 26 100 26s44 24 56 28" />
      </svg>;
  }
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
              <img src="/images/careers/hero-globe.webp" width="622" height="280" alt="" fetchPriority="high" decoding="async" />
              <span className="car-pedestal" />
              <span className="car-ring" />
              <span className="car-glint" />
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
              <PerkArt kind={p.art} />
              <SigIcon name={p.icon} className="car-perk-icon" />
              <h3>{p.title}</h3>
              <p>{p.text}</p>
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
