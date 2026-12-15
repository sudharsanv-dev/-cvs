import { getLocale } from "@/lib/i18n-server";

const titles = {
  services: ["Oracle Fusion HCM practice", "Oracle Fusion HCM implementation,", "integrations and support."],
  industries: ["Sector workforce blueprints", "Architected for", "complex sectors."],
  "case-studies": ["Project scenarios", "HCM projects at", "enterprise scale."],
  insights: ["Technical briefings & architecture", "Enterprise", "insights."],
  about: ["About Cloud Vantage Solutions", "Onshore strategy.", "Offshore precision."],
  careers: ["Careers at Cloud Vantage", "Build the future of", "Oracle Fusion HCM."],
  contact: ["Start a conversation", "Architect your", "next cloud move."],
} as const;
const arabic: Record<keyof typeof titles, readonly string[]> = {
  services: ["خدمات Oracle Fusion HCM", "تنفيذ وتكامل ودعم", "Oracle Fusion HCM."],
  industries: ["حلول القوى العاملة", "تمكين القطاعات", "حول العالم"],
  "case-studies": ["سيناريوهات المشاريع", "مشاريع الموارد البشرية", "على نطاق المؤسسات"],
  insights: ["موجزات تقنية", "رؤى", "المؤسسات"],
  about: ["عن كلاود فانتج", "استراتيجية محلية.", "ودقة في التنفيذ."],
  careers: ["فرص العمل", "ساهم في بناء مستقبل", "Oracle Fusion HCM"],
  contact: ["تواصل معنا", "خطط معنا", "لخطوتك السحابية التالية"],
};

export async function PracticeHeading({ page, lead, level = 1, display = false }: {
  page: keyof typeof titles; lead: string; level?: 1 | 2;
  /** Deep links (audit R-18): same look, but the selected entry title is the page h1. */
  display?: boolean;
}) {
  const words = (await getLocale()) === "ar" ? arabic[page] : titles[page];
  const Tag = display ? "p" : level === 1 ? "h1" : "h2";
  return <header className="practice-heading" data-practice={page}>
    <p className="practice-label">{words[0]}</p>
    <Tag id={page === "contact" && level === 2 ? "home-contact" : undefined} className={display ? "practice-display" : undefined}>{words[1]} <span>{words[2]}</span></Tag>
    <p className="practice-lead">{lead}</p>
  </header>;
}
