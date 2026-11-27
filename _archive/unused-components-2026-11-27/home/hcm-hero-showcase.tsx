import type { ReactNode } from "react";
import Image from "next/image";
import { getLocale } from "@/lib/i18n-server";

interface HcmModuleCard {
  id: string;
  label: string;

  delayClass: string;
  icon: ReactNode;
}

const HCM_MODULES: HcmModuleCard[] = [
  {
    id: "recruitment",
    label: "Recruitment",

    delayClass: "[animation-delay:0s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <path d="M8 2v4M16 2v4M4 9h16" />
        <path d="m9.5 14.5 1.8 1.8 3.5-3.8" />
      </svg>
    ),
  },
  {
    id: "core-hr",
    label: "Core HR",

    delayClass: "[animation-delay:0.8s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <circle cx="12" cy="7.5" r="2.7" />
        <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" />
        <circle cx="5.5" cy="9.5" r="2" />
        <path d="M2.5 17.5a3.3 3.3 0 0 1 4.5-3.1" />
        <circle cx="18.5" cy="9.5" r="2" />
        <path d="M21.5 17.5a3.3 3.3 0 0 0-4.5-3.1" />
      </svg>
    ),
  },
  {
    id: "payroll",
    label: "Payroll",

    delayClass: "[animation-delay:1.6s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <ellipse cx="12" cy="6.5" rx="6" ry="2.5" />
        <path d="M6 6.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
        <path d="M6 10.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
        <path d="M12 13v6.5M10.2 15.2c0-.7.8-1.2 1.8-1.2s1.8.5 1.8 1.2-.8 1.1-1.8 1.3-1.8.6-1.8 1.3.8 1.2 1.8 1.2 1.8-.5 1.8-1.2" />
      </svg>
    ),
  },
  {
    id: "learning",
    label: "Learning",

    delayClass: "[animation-delay:2.4s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <path d="m2 9 10-4.5L22 9l-10 4.5L2 9Z" />
        <path d="M6.5 11.2v4.3c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.3" />
        <path d="M21 9.5v5.5" />
      </svg>
    ),
  },
  {
    id: "talent-management",
    label: "Talent Management",

    delayClass: "[animation-delay:1.2s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <path d="M12 12.2c-1.5-1.6-4.2-1.4-5.2.5-.8 1.5.1 3.4 2.1 4.8L12 19.8l3.1-2.3c2-1.4 2.9-3.3 2.1-4.8-1-1.9-3.7-2.1-5.2-.5Z" />
        <path d="M4.5 15.5c-.8 1.5-.3 3.4 1.3 4.4l2.7 1.6M19.5 15.5c.8 1.5.3 3.4-1.3 4.4l-2.7 1.6" />
      </svg>
    ),
  },
  {
    id: "analytics",
    label: "Analytics",

    delayClass: "[animation-delay:2s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-6 sm:size-7">
        <path d="M4 20h16" />
        <path d="M6.5 17v-4M11.5 17v-7M16.5 17V9" />
        <path d="m5.5 10.5 5-3.5 3.5 2 4.5-4" />
        <path d="M15.5 5h3v3" />
      </svg>
    ),
  },
];

const arabicLabels: Record<string, string> = {
  recruitment: "التوظيف", "core-hr": "الموارد البشرية", payroll: "الرواتب", learning: "التعلم",
  "talent-management": "إدارة المواهب", analytics: "التحليلات",
};

export async function HcmHeroShowcase() {
  const ar = (await getLocale()) === "ar";
  return <div aria-hidden="true" className="cloud-scene" dir="ltr">
    <div className="cloud-orbits"><i /><i /><i /></div>
    <Image src="/images/hcm-cloud-core.svg" alt="" fill unoptimized loading="eager" className="cloud-core" />
    {HCM_MODULES.map(mod => (
      <div key={mod.id} data-module={mod.id} className={`cloud-module hero-float-card ${mod.delayClass}`}>
        {mod.icon}
        <span dir="auto">{ar ? arabicLabels[mod.id] : mod.label}</span>
      </div>
    ))}
  </div>;
}
