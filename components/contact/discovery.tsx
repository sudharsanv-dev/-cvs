import { PracticeHeading } from "@/components/practice-heading";
import { getLocale, getSite } from "@/lib/i18n-server";
import { InquiryForm } from "./inquiry-form";
import { OfficeTime } from "./office-time";

export async function Discovery({ home = false, service, from }: { home?: boolean; service?: string; from?: string }) {
  const { brand, collections, contactPage, offices, ui } = await getSite();
  const locale = await getLocale();
  const direct = contactPage.directContact;
  return <section id="contact" className="site-container discovery-layout">
    <div className="discovery-intro">
      <PracticeHeading page="contact" lead={contactPage.description} level={home ? 2 : 1} />
      <div className="office-stack">{offices.map(office => <div key={office.city}>
        <p><strong>{office.city}</strong> · {office.label}</p>
        <p className="office-address">{office.address}</p>
      </div>)}</div>
      <p className="office-hours">{locale === "ar" ? "التوقيت المحلي للمكتبين" : "Local time at both offices"} <OfficeTime locale={locale} /></p>
      <address className="office-links"><a href={`mailto:${brand.email}`} aria-label={direct.emailLabel + " " + brand.email}>{brand.email}</a><a href={brand.phoneHref}>{brand.phone}</a></address>
    </div>
    <div className="discovery-form">
      <InquiryForm brand={brand} contactPage={contactPage} retryWords={ui.contactRetry} interest={ui.contactInterest}
        serviceOptions={collections.services.entries.map(s => ({value:s.slug, label:s.shortTitle ?? s.title}))}
        initialService={service} originPath={from} chips={home} heading={locale === "ar" ? "استفسار حول مشروع" : "Project discovery form"} />
    </div>
  </section>;
}
