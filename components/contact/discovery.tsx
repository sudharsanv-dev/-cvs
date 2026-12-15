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
          <picture>
            <source srcSet="/images/home-delivery/contact-office.avif" type="image/avif" />
            <img
              src="/images/home-delivery/contact-office.webp"
              width={822}
              height={300}
              sizes="(max-width: 1050px) 92vw, 38vw"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </picture>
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
