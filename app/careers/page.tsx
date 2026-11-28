import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { PracticeHeading } from "@/components/practice-heading";
import { CareerOpenings } from "@/components/career-openings";
import { ButtonLink } from "@/components/ui";
import { Reveal } from "@/components/motion/reveal";
import { getSite, getLocale, localeAlternates } from "@/lib/i18n-server";


export async function generateMetadata(): Promise<Metadata> {
  const { careers, primaryNav } = await getSite();
  return { title: primaryNav.find((n) => n.href === "/careers")?.label, description: metaDescription(careers.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/careers") };
}

/** Careers (v3): content from https://cloudvan-ui.onrender.com/careers via content/site.ts. */
export default async function CareersPage() {
  const { brand, careers, offices, contactPage } = await getSite();
  const ar = (await getLocale()) === "ar";
  const mailto = (subject: string) => `mailto:${brand.email}?subject=${encodeURIComponent(subject)}`;
  const jobs = careers.openings.map(job => ({
    ...job, category: ar ? ({ Functional: "وظيفي", Technical: "تقني", "Redwood UI": "Redwood UI" })[job.category] : job.category,
  }));
  return <div className="site-container practice-page">
    <div className="careers-intro">
      <div><PracticeHeading page="careers" lead={careers.body[0]} /><ButtonLink href="#openings-title">{careers.openingsTitle} ↓</ButtonLink></div>
      <aside className="office-pair" aria-label={careers.locationsTitle}>{offices.map(office => <div key={office.city}>
        <h2>{office.city}</h2><p>{office.label}</p>
        <span>{jobs.filter(job => job.location.includes(office.city)).length} · {careers.openingsTitle}</span>
      </div>)}</aside>
    </div>
    <Reveal className="mt-12"><section aria-labelledby="openings-title">
      <h2 id="openings-title" className="type-section mb-6 text-ink">{careers.openingsTitle}</h2>
      <CareerOpenings jobs={jobs} all={ar ? "كل الوظائف" : "All roles"} search={ar ? "ابحث عن وظيفة أو مدينة" : "Search roles or cities"} empty={ar ? "لا توجد وظائف مطابقة." : "No matching roles. Try another city or role."} apply={careers.applyCta}
        applyStrings={careers.apply} privacyNoticeVersion={contactPage.privacyNoticeVersion} />
      <ButtonLink href={mailto(careers.emailSubject)} variant="text" className="mt-5">{careers.emailCta}</ButtonLink>
    </section></Reveal>
  </div>;
}
