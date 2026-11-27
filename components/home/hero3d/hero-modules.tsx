import type { ReactNode } from "react";

export interface HeroModuleNode {
  id: string;
  labelEn: string;
  labelAr: string;
  tooltipEn: string;
  tooltipAr: string;
  href: string;
  /** Desktop orbital position (% within the 3D stage box) */
  anchorX: number;
  anchorY: number;
  /** Target tilt bias [rx, ry] in radians when hovered */
  tiltBias: [number, number];
  /** Desk reflection focal shift X% */
  deskShiftX: number;
  floatDelay: number;
  icon: ReactNode;
}

export const HERO_MODULE_NODES: readonly HeroModuleNode[] = [
  {
    id: "core-hr",
    labelEn: "Core HR",
    labelAr: "الموارد البشرية",
    tooltipEn: "Global workforce structures & journeys",
    tooltipAr: "هياكل القوى العاملة ورحلات الموظفين",
    href: "/services/core-hr",
    anchorX: 30,
    anchorY: 16,
    tiltBias: [-0.1, -0.08],
    deskShiftX: 44,
    floatDelay: 0.4,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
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
    labelEn: "Payroll",
    labelAr: "الرواتب",
    tooltipEn: "Multi-country payroll & Fast Formulas",
    tooltipAr: "معالجة الرواتب العالمية وFast Formulas",
    href: "/services/payroll",
    anchorX: 70,
    anchorY: 16,
    tiltBias: [-0.1, 0.1],
    deskShiftX: 58,
    floatDelay: 1.1,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
        <ellipse cx="12" cy="6.5" rx="6" ry="2.5" />
        <path d="M6 6.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
        <path d="M6 10.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
        <path d="M12 13v6.5M10.2 15.2c0-.7.8-1.2 1.8-1.2s1.8.5 1.8 1.2-.8 1.1-1.8 1.3-1.8.6-1.8 1.3.8 1.2 1.8 1.2 1.8-.5 1.8-1.2" />
      </svg>
    ),
  },
  {
    id: "recruitment",
    labelEn: "Recruitment",
    labelAr: "التوظيف",
    tooltipEn: "Oracle Recruiting Cloud (ORC) pipelines",
    tooltipAr: "برامج استقطاب المواهب والتوظيف السحابي",
    href: "/services/talent",
    anchorX: 11,
    anchorY: 44,
    tiltBias: [0, -0.14],
    deskShiftX: 38,
    floatDelay: 0,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <path d="M8 2v4M16 2v4M4 9h16" />
        <path d="m9.5 14.5 1.8 1.8 3.5-3.8" />
      </svg>
    ),
  },
  {
    id: "learning",
    labelEn: "Learning",
    labelAr: "التعلم",
    tooltipEn: "Oracle Learning Cloud & guided paths",
    tooltipAr: "مسارات التعلم والتطوير المؤسسي",
    href: "/services/talent",
    anchorX: 89,
    anchorY: 42,
    tiltBias: [-0.04, 0.14],
    deskShiftX: 64,
    floatDelay: 1.8,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
        <path d="m2 9 10-4.5L22 9l-10 4.5L2 9Z" />
        <path d="M6.5 11.2v4.3c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.3" />
        <path d="M21 9.5v5.5" />
      </svg>
    ),
  },
  {
    id: "talent-management",
    labelEn: "Talent Management",
    labelAr: "إدارة المواهب",
    tooltipEn: "Goals, reviews & succession planning",
    tooltipAr: "إدارة الأهداف والأداء والتعاقب الوظيفي",
    href: "/services/talent",
    anchorX: 14,
    anchorY: 74,
    tiltBias: [0.1, -0.12],
    deskShiftX: 40,
    floatDelay: 0.9,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
        <path d="M12 12.2c-1.5-1.6-4.2-1.4-5.2.5-.8 1.5.1 3.4 2.1 4.8L12 19.8l3.1-2.3c2-1.4 2.9-3.3 2.1-4.8-1-1.9-3.7-2.1-5.2-.5Z" />
        <path d="M4.5 15.5c-.8 1.5-.3 3.4 1.3 4.4l2.7 1.6M19.5 15.5c.8 1.5.3 3.4-1.3 4.4l-2.7 1.6" />
      </svg>
    ),
  },
  {
    id: "analytics",
    labelEn: "Analytics",
    labelAr: "التحليلات",
    tooltipEn: "OTBI, BI Publisher & HDL integrations",
    tooltipAr: "تقارير OTBI وBI Publisher وتكاملات HDL",
    href: "/services/integrations",
    anchorX: 87,
    anchorY: 73,
    tiltBias: [0.1, 0.12],
    deskShiftX: 62,
    floatDelay: 2.2,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 sm:size-6">
        <path d="M4 20h16" />
        <path d="M6.5 17v-4M11.5 17v-7M16.5 17V9" />
        <path d="m5.5 10.5 5-3.5 3.5 2 4.5-4" />
        <path d="M15.5 5h3v3" />
      </svg>
    ),
  },
];
