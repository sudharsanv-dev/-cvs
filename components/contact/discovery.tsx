import { HashTargetFocus } from "@/components/a11y/hash-target-focus";
import { PracticeHeading } from "@/components/practice-heading";
import { getLocale, getSite } from "@/lib/i18n-server";
import { InquiryForm } from "./inquiry-form";
import { OfficeTime } from "./office-time";

const ic = "mt-0.5 size-5 shrink-0 text-[#56B8FF]";
const svg = (d: React.ReactNode) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={ic}>{d}</svg>
);
const PIN = svg(<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>);
const PHONE = svg(<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />);
const MAIL = svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6 8.5 7 8.5-7" /></>);
const CLOCK = svg(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);

export async function Discovery({ home = false, service, from }: { home?: boolean; service?: string; from?: string }) {
  const site = await getSite();
  const { brand, collections, contactPage, offices, ui } = site;
  const locale = await getLocale();
  const direct = contactPage.directContact;
  const band = home ? site.home.contactBand : null;
  const formHeading = band ? band.formTitle : contactPage.formHeading;

  // Jump target for same-page "#contact" links (the hero's "Talk to an Expert"): focus lands on the
  // form wrapper, so the next Tab reaches the first form field (components/a11y/hash-target-focus.tsx).
  return <section id="contact" data-hash-target="" aria-labelledby={band ? "home-contact" : undefined}
    className={`site-container discovery-layout${band ? " discovery-band" : ""}`}>
    <HashTargetFocus />
    <div className="discovery-intro">
      {band ? <header className="practice-heading">
        <p className="sig-eyebrow">{band.eyebrow}</p>
        <h2 id="home-contact">{band.titleWhite} <span className="sig-h1-accent">{band.titleAccent}</span></h2>
        <p className="practice-lead">{band.lead}</p>
      </header> : <PracticeHeading page="contact" lead={contactPage.description} level={home ? 2 : 1} />}
      {band && (
        <div className="discovery-office-media sig-glass-card" aria-hidden="true">
          <svg viewBox="0 0 640 260" preserveAspectRatio="xMidYMid slice" className="block size-full" focusable="false">
            <defs>
              <linearGradient id="rec-wall" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0C1B2E" />
                <stop offset="65%" stopColor="#1D2B3D" />
                <stop offset="100%" stopColor="#2A241E" />
              </linearGradient>
              <linearGradient id="rec-cove" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity=".12" />
                <stop offset="50%" stopColor="#FEF3C7" stopOpacity=".8" />
                <stop offset="100%" stopColor="#D97706" stopOpacity=".25" />
              </linearGradient>
              <linearGradient id="rec-glass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7DD3FC" stopOpacity=".16" />
                <stop offset="100%" stopColor="#081321" stopOpacity=".65" />
              </linearGradient>
            </defs>
            <rect width="640" height="260" fill="url(#rec-wall)" />
            {/* Left architectural glass conference partitions */}
            <rect x="0" y="0" width="210" height="240" fill="url(#rec-glass)" />
            <g stroke="#0F172A" strokeWidth="4">
              <line x1="65" y1="0" x2="65" y2="230" />
              <line x1="135" y1="0" x2="135" y2="225" />
              <line x1="205" y1="0" x2="205" y2="220" />
            </g>
            <rect x="18" y="96" width="188" height="28" fill="#7DD3FC" fillOpacity=".08" />
            {/* Right fluted timber & warm recessed architectural lobby wall */}
            <g stroke="#3F2E21" strokeWidth="5" strokeOpacity=".55">
              <line x1="560" y1="0" x2="560" y2="220" />
              <line x1="576" y1="0" x2="576" y2="220" />
              <line x1="592" y1="0" x2="592" y2="220" />
              <line x1="608" y1="0" x2="608" y2="220" />
              <line x1="624" y1="0" x2="624" y2="220" />
            </g>
            {/* Ceiling & wall warm linear cove lighting */}
            <line x1="230" y1="34" x2="545" y2="34" stroke="url(#rec-cove)" strokeWidth="4" strokeLinecap="round" />
            <rect x="240" y="38" width="295" height="90" fill="#FDE68A" fillOpacity=".06" />
            {/* Sculptural clean architectural reception counter (no people, no text, no logos) */}
            <path d="M235 260V152c0-6 5-10 11-10h272c6 0 11 4 11 10v108Z" fill="#CBD5E1" fillOpacity=".9" />
            <path d="M235 152h294v8H235Z" fill="#F8FAFC" />
            <rect x="355" y="132" width="44" height="10" rx="2" fill="#0F172A" />
            {/* Subtle minimalist interior plant accent */}
            <ellipse cx="520" cy="142" rx="18" ry="12" fill="#065F46" />
            <ellipse cx="508" cy="134" rx="13" ry="9" fill="#047857" />
            <ellipse cx="530" cy="133" rx="12" ry="8" fill="#059669" />
          </svg>
        </div>
      )}
      {band ? <ul className="contact-icon-list">
        {offices.map(office => <li key={office.city}>{PIN}<span><strong>{office.city}</strong> · {office.label}<span className="office-address">{office.address}</span></span></li>)}
        <li>{PHONE}<a href={brand.phoneHref}><span dir="ltr">{brand.phone}</span></a></li>
        <li>{MAIL}<a href={`mailto:${brand.email}`} aria-label={direct.emailLabel + " " + brand.email}><bdi dir="ltr">{brand.email}</bdi></a></li>
        <li>{CLOCK}<span>{contactPage.localTimeLabel} <OfficeTime locale={locale} /></span></li>
      </ul> : <>
        <div className="office-stack">{offices.map(office => <div key={office.city}>
          <p><strong>{office.city}</strong> · {office.label}</p>
          <p className="office-address">{office.address}</p>
        </div>)}</div>
        <p className="office-hours">{contactPage.localTimeLabel} <OfficeTime locale={locale} /></p>
        <address className="office-links"><a href={`mailto:${brand.email}`} aria-label={direct.emailLabel + " " + brand.email}><bdi dir="ltr">{brand.email}</bdi></a><a href={brand.phoneHref}><span dir="ltr">{brand.phone}</span></a></address>
      </>}
    </div>
    <div className="discovery-form" data-hash-focus="" role="group" aria-labelledby="inquiry-form-title">
      <InquiryForm brand={brand} contactPage={contactPage} retryWords={ui.contactRetry} interest={ui.contactInterest}
        serviceOptions={collections.services.entries.map(s => ({value:s.slug, label:s.shortTitle ?? s.title}))}
        optionalLabel={band ? (locale === "ar" ? "الشركة والهاتف (اختياري)" : "Company and phone (optional)") : undefined}
        initialService={service} originPath={from} heading={formHeading} />
    </div>
  </section>;
}
