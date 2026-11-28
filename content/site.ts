import { insightArticles } from "./insight-articles";
/**
 * Cloud Vantage Solutions: single source of site content.
 * Real company details were taken from the existing staging repo
 * (C:\website\cloud-vantage-solutions\web\content). Do not invent clients,
 * metrics or certifications. Mark anything unapproved with [CONTENT_PENDING].
 */

export const brand = {
  name: "Cloud Vantage Solutions",
  shortName: "Cloud Vantage",
  partnerLabel: "Oracle Partner",
  positioning:
    "Global Oracle Fusion HCM consulting, implementation and cloud delivery for enterprise HR teams.",
  commitment:
    "We are committed to providing our customers with exceptional service while offering our employees the best training.",
  email: "info@cloudvantagesolutions.com",
  phone: "+91 99400 98685",
  phoneHref: "tel:+919940098685",
  logo: { src: "/images/brand/cvs-logo.webp", width: 235, height: 199 },
  ogImage: "/images/brand/og.png",
  copyrightYear: 2026,
  socials: [
    { name: "LinkedIn", href: "https://www.linkedin.com/company/cloud-vantage-solutions/" },
    { name: "X", href: "https://twitter.com/cloud_vantage_s" },
    { name: "Facebook", href: "https://www.facebook.com/cloudvantage/" },
    { name: "Instagram", href: "https://www.instagram.com/cloudvantages/" },
    { name: "YouTube", href: "https://www.youtube.com/@CloudVantageSolutions/" },
  ],
} as const;

export const offices = [
  {
    label: "Registered Office & Offshore Development Centre",
    city: "Madurai",
    address: "Madurai - 625 402, Tamil Nadu, India",
    // Structured fields for JSON-LD (lib/seo.ts)
    locality: "Madurai",
    postalCode: "625402",
    region: "Tamil Nadu",
  },
  {
    label: "Delivery Center",
    city: "Chennai",
    address: "Pallikaranai, Chennai - 600117, Tamil Nadu, India",
    streetAddress: "Pallikaranai",
    locality: "Chennai",
    postalCode: "600117",
    region: "Tamil Nadu",
  },
] as const;

export type NavItem = { label: string; href: string; dropdown?: "expertise" | "industries" };

/** The logo ("Cloud Vantage Solutions") is the home link, so Home is not repeated here. */
export const primaryNav: NavItem[] = [
  { label: "Expertise", href: "/services", dropdown: "expertise" },
  { label: "Industries", href: "/industries", dropdown: "industries" },
  { label: "Case Studies", href: "/case-studies" },
  { label: "Insights", href: "/insights" },
  { label: "Careers", href: "/careers" },
  { label: "About", href: "/about" },
];

/** Case studies moved out of main nav per approved design; linked from Footer and Insights page. */
export const caseStudiesNav: NavItem = { label: "Case studies", href: "/case-studies" };

export const contactCta: NavItem = { label: "Contact Us", href: "/contact" };

export const legalNav: NavItem[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Accessibility", href: "/accessibility" },
];

export interface Leader {
  id: string;
  name: string;
  role: string;
  image: string;
  bio: string;
  linkedin?: string;
}

export const leaders: readonly Leader[] = [
  {
    id: "jeevanantham",
    name: "Jeevanantham R.",
    role: "Founder & Director",
    image: "/images/leadership/jeevanantham.png",
    bio: "Jeevanantham R, the founder and director of Cloud Vantage Solutions is a lead Oracle HCM Cloud Solution Architect who brings over 20+ years of extensive experience and expertise to the table. With a strong commitment to delivering innovative solutions, he plays a pivotal role in spearheading the growth and success of our company. In his capacity, he oversees Service Delivery and Global operations. Prior to founding Cloud Vantage he held key positions at renowned companies, including Bahwan Cybertek, Hexaware Transsys and others.",
    linkedin: "https://www.linkedin.com/company/cloud-vantage-solutions/",
  },
  {
    id: "mahendran",
    name: "Mahendran P",
    role: "Delivery Head",
    image: "/images/leadership/mahendran.png",
    bio: "With more than 18 years of overall IT experience in Oracle and related Technologies involving a spectrum of responsibilities, Mahendran P has hands-on project implementation experience in Agile methodology. At Cloud Vantage Solutions, he leads the Oracle Fusion HCM Core Architecture, Fast Formulas, and Fusion Integration (OIC/ICS/SOA) competence tracks.",
    linkedin: "https://www.linkedin.com/company/cloud-vantage-solutions/",
  },
  {
    id: "ilampooranan",
    name: "Ilampooranan C.S",
    role: "Technical Head",
    image: "/images/leadership/ilampooranan.png",
    bio: "C. S. ILAMPOORANAN, who serves as technical lead forms an integral part of the Cloud Vantage Solutions team. With over two decades of experience in Oracle Developer Suite and Oracle EBS experience, he takes charge of implementing customised solutions for our clients. His deep understanding of Oracle HCM Cloud Suite, coupled with passion for technology, enables him to provide guidance and expertise in delivering highly effective solutions.",
    linkedin: "https://www.linkedin.com/company/cloud-vantage-solutions/",
  },
  {
    id: "srinivas",
    name: "Srinivas A",
    role: "Sales and Marketing Specialist",
    image: "/images/leadership/srinivas.png",
    bio: "Srinivas A, our dedicated Sales and Marketing Specialist is driven by a profound passion for identifying and delivering solutions that precisely align with our clients needs and expectations. In his role, he assumes responsibility for crafting and executing our sales strategy, fostering growth and undertaking business development initiatives that drive the success of Cloud Vantage Solutions.",
    linkedin: "https://www.linkedin.com/company/cloud-vantage-solutions/",
  },
] as const;

/**
 * Home page copy.
 *
 * Since the v3 redesign (2026-11-20) the Home sections below `hero` … `leadership`
 * use the owner's content from https://cloudvan-ui.onrender.com/ (owner instruction:
 * "take content only from this website"). Wording is kept; section headings and
 * button labels were set in sentence case (plan §8.1); module and pillar names keep
 * the source capitalisation. The stats are the owner's published claims.
 * [CONTENT_PENDING: owner to confirm the stat values and "20+ years" before launch.]
 *
 * `delivery`, `transfer` and the case-study teaser are no longer rendered on Home
 * (not on the onrender site) but are kept for the planned motion work. `contact`
 * reuses the approved Contact page description and is still the closing CTA.
 */
export const home = {
  hero: {
    eyebrow: "ORACLE FUSION HCM CLOUD PARTNER",
    title: "Accelerating Enterprise Value with Oracle Fusion HCM Cloud",
    titleWhite: "Accelerating Enterprise Value with",
    titleAccent: "Oracle Fusion HCM Cloud",
    lead: "Strategy, implementation and managed services to modernize your workforce, enhance employee experience and drive measurable business value.",
    primaryCta: { label: "Explore Our Expertise", href: "/services" },
    secondaryCta: { label: "Talk to an Expert", href: "/contact" },
    stageLabel: "Cloud Vantage Solutions",
  },
  serviceCards: {
    sectionTitle: "Oracle Fusion HCM Solutions",
    cards: [
      {
        slug: "core-hr",
        title: "Core HR & Global Workforce",
        summary: "Unified employee data, workforce management and global HR operations.",
        icon: "people",
        miniature: "panels",
      },
      {
        slug: "talent",
        title: "Talent & Recruiting (ORC)",
        summary: "End-to-end talent lifecycle from attraction to onboarding.",
        icon: "calendar",
        miniature: "cubes",
      },
      {
        slug: "payroll",
        title: "Payroll & Compensation",
        summary: "Accurate, compliant payroll and flexible compensation management.",
        icon: "coins",
        miniature: "coins",
      },
      {
        slug: "integrations",
        title: "HDL & BI Reporting",
        summary: "Secure data loading and actionable HCM analytics and reporting.",
        icon: "chart",
        miniature: "bars",
      },
    ],
  },
  /* Same figures as home.stats (owner's published claims; see the CONTENT_PENDING note there). */
  trustStrip: {
    title: "Trusted Oracle Fusion HCM Partner for Global Enterprises",
    stats: [
      { icon: "calendar", value: "20+", label: "Years of Experience" },
      { icon: "people", value: "30+", label: "HCM Implementations" },
      { icon: "globe", value: "10+", label: "Countries" },
      { icon: "layers", value: "5+", label: "Cloud Offerings" },
    ],
  },
  /* [CONTENT_PENDING: owner to confirm wording] */
  credibility: {
    sectionLabel: "Partnership & credentials",
    partner: "Oracle Partner",
    items: [
      { icon: "wreath", label: "Certified HCM Consultants" },
      { icon: "layers", label: "End-to-End HCM Services" },
      { icon: "pin", label: "Delivery Centres in Chennai & Madurai" },
      { icon: "globe", label: "Clients across the Middle East & USA" },
    ],
  },
  /** Global delivery band. Points reuse home.why / about copy (Chennai & Madurai centres, Middle East & USA clients). */
  globalDelivery: {
    eyebrow: "Global delivery, local impact",
    titleWhite: "Global Workforce /",
    titleAccent: "Delivery Presence",
    lead: "A connected delivery model that combines Oracle Fusion HCM expertise, distributed teams and enterprise-grade support to deliver consistent results across regions.",
    points: [
      { icon: "globe", title: "Global Delivery", text: "Onshore strategy with offshore delivery centres in Chennai and Madurai, India." },
      { icon: "people", title: "Distributed Teams", text: "Certified Oracle Fusion HCM consultants working as one extended team." },
      { icon: "shield", title: "Enterprise Support", text: "Round-the-clock technical execution and support for clients in the Middle East and USA." },
    ],
  },
  /** Home contact band heading (the form and office details are the existing Discovery section). */
  contactBand: {
    eyebrow: "Let's work together",
    titleWhite: "Start a",
    titleAccent: "Conversation",
    lead: "Tell us about your goals. Our Oracle Fusion HCM experts will help you explore the right approach for your organization.",
    formTitle: "Project Discovery",
  },
  stats: [
    { value: "20+", label: "Years in operation" },
    { value: "30+", label: "Successful implementations" },
    { value: "10+", label: "Countries served" },
    { value: "5+", label: "Cloud offerings" },
  ],
  expertise: {
      previewLabel: "Illustrative dashboard",
    title: "Our Oracle Cloud expertise",
    intro: "Comprehensive fusion solutions tailored to elevate your enterprise architecture.",
    cta: "Learn more",
    areas: [
      {
        id: "core-hr",
        title: "Core HR & Global Workforce",
        text: "Establish enterprise workforce structures, person models, and automated employee journeys from hire to retire.",
        items: ["Workforce Structures", "Position & Job Management", "Journeys & Onboarding", "Health & Safety"],
      },
      {
        id: "payroll",
        title: "Payroll & Compensation",
        text: "Automate localized multi-country payroll calculations, retroactive pay runs, Fast Formulas, and total rewards.",
        items: ["Global Payroll Processing", "Fast Formulas Architecture", "Salary Basis & Cycles", "Total Compensation Statements"],
      },
      {
        id: "time-and-absence",
        title: "Time & Absence Management",
        text: "Simplify complex leave policies, shift scheduling, time card approvals, and automated accrual plan balances.",
        items: ["Time Card Rule Templates", "Accrual & Donation Plans", "Shift & Roster Scheduling", "Absence Approvals & Delegation"],
      },
      {
        id: "talent",
        title: "Talent & Recruiting (ORC)",
        text: "Attract top candidates with Oracle Recruiting Cloud, align employee goals, and optimize performance cycles.",
        items: ["Oracle Recruiting Cloud (ORC)", "Goal & Performance Reviews", "Succession Planning", "Oracle Learning Cloud"],
      },
      {
        id: "redwood",
        title: "Redwood UI & VBS Extensions",
        text: "Design bespoke employee experiences utilizing Oracle Visual Builder Studio (VBS), JavaScript chains, and Business Rules.",
        items: ["Visual Builder Studio (VBS)", "Express & Advanced Business Rules", "Custom Guided Journeys", "Modern Redwood Pages"],
      },
      {
        id: "integrations",
        title: "HDL & BI Reporting",
        text: "High-volume data migration with HDL/HSDL, scheduled HCM Extracts, REST APIs, and deep OTBI/BI Publisher reporting.",
        items: ["HCM Data Loader (HDL)", "HCM Inbound/Outbound Extracts", "REST/SOAP API Integrations", "OTBI & BI Publisher Analytics"],
      },
    ],
  },
  why: {
    title: "Why Cloud Vantage Solutions?",
    intro: "Delivering measurable business value through deep technical expertise and strategic global deployment.",
    pillars: [
      {
        label: "The Vantage Advantage",
        title: "20+ Years of Oracle Cloud Mastery",
        text: "Founded by industry veterans with extensive real-world experience, we don't just implement software; we architect scalable solutions that map precisely to your business objectives across real estate, healthcare, and logistics sectors.",
        points: ["Industry-Specific Customizations", "Rapid Implementation Methodology", "Post-Go-Live Managed Services"],
      },
      {
        label: "Global Delivery Model",
        title: "Onshore Strategy, Offshore Precision",
        text: "Headquartered in Madurai with state-of-the-art offshore delivery centers in Chennai and Madurai, India. This hybrid model guarantees enterprise-grade architectural design coupled with highly cost-effective, round-the-clock technical execution and support.",
        points: ["Madurai Strategic HQ", "Chennai & Madurai Delivery Centers", "24/7 Technical Support Lifecycle"],
      },
      {
        label: "Cross-Sector Expertise",
        title: "Built for Complex Environments",
        text: "We specialize in deploying Oracle Fusion modules in industries with rigid compliance, massive workforces, and intricate supply chains. Whether it is oil & gas drilling or retail pharmacy, we know how to configure the cloud for your reality.",
        points: ["Real Estate & Investment", "Oil, Gas & Automotive", "Pharmacy & Healthcare"],
      },
    ],
  },
  insights: {
    title: "Latest insights",
    intro: "Expert perspectives on Oracle Cloud, digital transformation, and enterprise strategy.",
    cta: "Read insight",
    posts: [
      {
        date: "2026-10-12",
        dateLabel: "October 12, 2026",
        /** Article slug in collections.insights (the card links to /insights/[slug]). */
        slug: "maximizing-roi-with-oracle-fusion-hcm",
        title: "Maximizing ROI with Oracle Fusion HCM",
        text: "Discover proven strategies to optimize your human capital management deployment for long-term scalability and user adoption.",
      },
      {
        date: "2026-09-28",
        dateLabel: "September 28, 2026",
        /** Article slug in collections.insights (the card links to /insights/[slug]). */
        slug: "migrating-legacy-hrms-to-oracle-fusion-hcm",
        title: "Migrating Legacy HRMS to Oracle Fusion HCM",
        text: "A comprehensive roadmap for enterprises transitioning from on-premise PeopleSoft / EBS HRMS systems to modern Oracle Cloud HCM.",
      },
      {
        date: "2026-09-15",
        dateLabel: "September 15, 2026",
        /** Article slug in collections.insights (the card links to /insights/[slug]). */
        slug: "modernizing-employee-journeys-with-redwood-ui",
        title: "Modernizing Employee Journeys with Redwood UI",
        text: "How Oracle Redwood UI and Visual Builder Studio enable streamlined employee self-service and personalized workforce experiences.",
      },
    ],
  },
  industries: {
    title: "Architected for complex sectors.",
    intro: "Delivering tailored Oracle solutions across complex, high-compliance sectors.",
      descriptions: ["Manage workforce operations across property portfolios.","Coordinate compensation and talent across financial portfolios.","Track certifications and schedule teams across pharmacy locations.","Manage rotational crews and multi-country payroll.","Connect plant shifts, workforce skills and recruiting.","Track offshore certifications and crew rotations.","Coordinate site onboarding, project staffing and safety compliance.","Schedule fleet teams and manage overtime across regional hubs.","Track research teams, qualifications and project assignments.","Coordinate clinical rosters and workforce credentials."],
    names: ["Real Estate", "Investment", "Pharmacy", "Oil & Gas", "Automotive", "Drilling", "Construction", "Logistics", "Science", "Health"],
  },
  /**
   * Record journey (redesign Phase 3, 2026-11-21). Stage names follow the owner-approved
   * lifecycle; highlights reuse the onrender service capabilities verbatim.
   * DRAFT (owner approval needed): `intro`, the `record` labels and the Retirement highlights.
   */
  journey: {
    eyebrow: "The Oracle Fusion HCM journey",
    title: "Employee Lifecycle",
    intro: "A connected, modern employee journey on Oracle Fusion HCM — from hire to retirement, in one unified record.",
    recordLabel: "Employee record",
    cta: "Explore",
    stages: [
      { id: "hire", step: "Hire", service: "talent", record: "Candidate", highlights: ["Oracle Recruiting Cloud (ORC)", "Automated Candidate Screening"] },
      { id: "core-hr", step: "Core HR", service: "core-hr", record: "Assignment", highlights: ["Global Workforce Structures", "Guided Journeys & Onboarding"] },
      { id: "time", step: "Time & Absence", service: "time-and-absence", record: "Schedule", highlights: ["Custom Time Card Layouts", "Accrual & Compensatory Plans"] },
      { id: "payroll", step: "Payroll", service: "payroll", record: "Pay", highlights: ["Global Payroll Processing", "Retroactive Pay Processing"] },
      { id: "growth", step: "Talent Growth", service: "talent", record: "Goals", highlights: ["Continuous Goal Management", "Succession & Learning Paths"] },
      { id: "retirement", step: "Retirement", service: "core-hr", record: "Leaver", highlights: ["Offboarding journeys", "Final pay and records"] },
    ],
    /**
     * Layers around the record (redesign Phase 4). Highlights reuse service capabilities verbatim.
     * DRAFT (owner approval needed): the two `text` lines.
     */
    layers: {
      experience: {
        label: "Experience layer",
        service: "redwood",
        text: "How every person sees and updates the record.",
        highlights: ["VBS Page Extensions", "Guided Journeys Personalization"],
      },
      data: {
        label: "Data layer",
        service: "integrations",
        text: "How the record is loaded, connected and reported on.",
        highlights: ["HCM Data Loader (HDL/HSDL) Scripts", "OTBI Subject Area Analytics"],
      },
    },
  },
  leadership: {
    title: "Our leadership",
    subtitle: "The architects behind our global Oracle Fusion HCM delivery model.",
    cta: "About us",
  },
  delivery: {
    eyebrow: "Illustrative rollout",
    title: "Delivery in practice",
    intro:
      "A project team maps local approval requirements before loading worker assignments. A pilot group rehearses transfers and checks who can see each record.",
  },
  transfer: {
    label: "Illustrative example",
    title: "One worker transfer, step by step",
    steps: [
      { title: "Request transfer", text: "The manager records the new assignment and its effective date." },
      { title: "Approve assignment", text: "HR reviews the change and the right approver confirms it." },
      { title: "Check payroll impact", text: "Payroll confirms how the transfer affects pay before it takes effect." },
    ],
  },
  contact: {
    eyebrow: "Inquiry",
    title: "Discuss your Oracle Fusion HCM initiative",
    text: "Tell us about the system you’re working on and the change you have in mind.",
    cta: "Discuss your HCM project",
  },
} as const;

/**
 * About page copy: from https://cloudvan-ui.onrender.com/about (owner instruction, 2026-11-20).
 * Not imported: the client/partner logo images and the two anonymous testimonials
 * ("HR Director, Leading Retail Enterprise, Dubai"; "Chief Financial Officer, Global
 * Manufacturing Corp, USA"). [CONTENT_PENDING: add only if the owner confirms they are
 * genuine and has the clients' permission; plan rule: never publish unverified testimonials.]
 */
export const about = {
  title: "About Cloud Vantage",
  lead: "Architecting enterprise futures across Chennai and Madurai.",
  description: `${brand.name}: Oracle Fusion HCM Cloud consulting, architecting enterprise futures across Chennai and Madurai.`,
  story: {
    title: "Our story",
    paragraphs: [
      "Cloud Vantage Solutions, is the most reliable and preferred partner in Oracle’s illustrious realm of HCM Cloud in the Middle Eastern region and USA. Our prestigious headquarters located in the vibrant city of Madurai radiates commitment while offshore development centres nestled in India specifically Chennai & Madurai amplify our global reach and prowess. Driven by commitment and enthusiasm, our tireless pursuits of innovation propel us forward.",
      "Unleashing the power of Oracle HCM Cloud we facilitate organisations streamline their human capital management processes for unparalleled efficiency. We offer a comprehensive suite of functionalities encompassing from employee Experience to HR and Benefits, to Talent Management and Recruiting, to Workforce Management, HR analytics, payroll management and more.",
      "Dedicated exclusively to Oracle Fusion HCM, we deliver tailored end-to-end human capital solutions encompassing Global HR, Payroll, Talent, Workforce Management, and Redwood UI extensions.",
      "At Cloud Vantage, we pride ourselves on our commitment to customer satisfaction. Our expert team collaborates closely with the clients to empower them with customised features and solutions that align with their unique business goals. We value transparency and open communication, building trust and long-term partnerships with our clients.",
      "Unlock the potential of innovation and discover the transformation with us.",
    ],
  },
  mission: {
    label: "Our mission",
    quote: "We help manage the most important asset of any company — its people.",
    text: "By deploying tailored Oracle Fusion HCM solutions, we empower workforces and streamline complex human capital realities.",
  },
  drivingForce: {
    title: "Our driving force",
    items: [
      {
        title: "Our vision",
        text: "To emerge as a globally preeminent consulting firm and the most preferred partner for organisations, fostering an inclusive vibrant environment where clients, partners and employees discover a profound sense of belonging while upholding our fundamental principles.",
      },
      {
        title: "Our mission",
        text: "Empowering organizations, realize immense potential by meticulously crafting innovative Cloud Solutions through unrestrained commitment and unwavering integrity ensuring unparalleled contentment within an ambiance of unbridled joy.",
      },
    ],
  },
  values: {
    title: "Our core values",
    items: [
      { title: "Innovation", text: "Embracing future-ready technologies." },
      { title: "Integrity", text: "Building transparent, lasting partnerships." },
      { title: "Excellence", text: "Delivering unsurpassed technical quality." },
      { title: "Client-Centricity", text: "Your success is our ultimate goal." },
    ],
  },
  leadership: {
    title: "Our leadership",
    subtitle: "The architects behind our global Oracle Fusion HCM delivery model.",
  },
  /** About-page FAQ (also published as FAQPage structured data). Facts only from this file. */
  faq: {
    title: "Frequently asked questions",
    items: [
      {
        q: "What does Cloud Vantage Solutions do?",
        a: "We are an Oracle Partner dedicated exclusively to Oracle Fusion HCM Cloud. We plan, implement, extend and support Oracle HCM for enterprise HR teams.",
      },
      {
        q: "Which Oracle Fusion HCM modules do you cover?",
        a: "Core HR and Global Human Resources, Payroll and Compensation, Time and Labor with Absence Management, Talent Management and Recruiting (ORC), Redwood UI with Visual Builder Studio, and HCM integrations with BI reporting.",
      },
      {
        q: "Where are you located?",
        a: "Our registered office and offshore development centre is in Madurai, Tamil Nadu, and our delivery center is in Pallikaranai, Chennai.",
      },
      {
        q: "Which regions do you work with?",
        a: "We partner with organisations in the Middle East and the USA, delivering from our centres in India. This website is available in English and Arabic.",
      },
      {
        q: "How do we start a project with you?",
        a: "Send us a message through the contact page, or email info@cloudvantagesolutions.com. Tell us which modules and goals you have in mind and our team will arrange a discovery conversation.",
      },
      {
        q: "Are you hiring?",
        a: "Yes. Current openings are listed on our careers page, where you can apply online with your CV.",
      },
    ],
  },
} as const;

/** Careers page copy: from https://cloudvan-ui.onrender.com/careers (owner instruction, 2026-11-20). */
export const careers = {
  title: "Join our team",
  description: "Build the future of Oracle Fusion HCM enterprise solutions with us.",
  heading: "Why Cloud Vantage Solutions?",
  body: [
    "We are always looking for passionate Oracle Fusion HCM functional consultants, technical developers, and Redwood UI specialists to join our global delivery teams in Chennai and Madurai.",
  ],
  openingsTitle: "Open positions",
  // "Apply now" opens the on-site application form (POST /api/v1/careers/apply, CV attached),
  // with opening slugs matching the API's careers.jobs.<slug>.
  applyCta: "Apply now",
  apply: {
    title: "Apply for this role",
    intro: "Send your details and CV. Our recruiting team will reply by email.",
    name: "Full name",
    email: "Email",
    phone: "Phone (optional)",
    linkedin: "LinkedIn profile (optional)",
    linkedinHint: "https://www.linkedin.com/in/…",
    notes: "Anything you’d like us to know (optional)",
    resume: "CV",
    resumeHint: "PDF or Word (.docx), up to 5 MB",
    consentBefore: "I agree to the",
    consentLink: "privacy notice",
    consentAfter: "and to Cloud Vantage storing my application to assess it for this and similar roles.",
    submit: "Send application",
    sending: "Sending…",
    cancel: "Cancel",
    close: "Close",
    success: "Thank you. We’ve received your application and will contact you by email.",
    referenceLabel: "Your reference",
    errors: {
      required: "Please enter your name, a valid email, attach your CV and accept the privacy notice.",
      resumeType: "Your CV must be a PDF or Word (.docx) file.",
      resumeSize: "Your CV must be 5 MB or smaller.",
      linkedin: "Enter a LinkedIn profile address starting with https://, or leave it empty.",
      rateLimited: "Too many attempts. Please wait a few minutes and try again.",
      server: "We couldn’t send your application. Please try again, or email us your CV.",
    },
  },
  openings: [
    { category: "Functional", slug: "senior-hcm-functional-consultant", title: "Senior Oracle Fusion HCM Functional Consultant (Core HR & Payroll)", location: "Chennai, India", type: "Full-Time" },
    { category: "Technical", slug: "hcm-technical-developer", title: "Oracle Fusion HCM Technical Developer (HDL, Fast Formulas & OTBI)", location: "Chennai, India", type: "Full-Time" },
    { category: "Redwood UI", slug: "redwood-vbs-specialist", title: "Redwood UI & VBS Specialist (Oracle HCM Extensions)", location: "Madurai, India", type: "Full-Time" },
    { category: "Functional", slug: "orc-talent-specialist", title: "Oracle Recruiting Cloud (ORC) & Talent Specialist", location: "Madurai, India", type: "Full-Time" },
  ],
  locationsTitle: "Where we work",
  emailCta: "Ask about careers",
  emailSubject: "Careers inquiry",
} as const;

/** The employee portal is independent of the site's staff SSO. */
export function employeePortalUrl(): string {
  const placeholder = "https://example.com/";
  try {
    const url = new URL(process.env.EMPLOYEE_PORTAL_URL ?? placeholder);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : placeholder;
  } catch {
    return placeholder;
  }
}

export type Entry = {
  slug: string;
  title: string;
  description: string;
  /** Short concrete output shown on the Home services panel (plan §8.1). Legacy, unused since v3. */
  output?: string;
  /** Compact label: Home cards and the contact form's inquiry type (backend limit: 40 characters). */
  shortTitle?: string;
  /** Small label above the title, e.g. "Module 01". */
  label?: string;
  /** "Key capabilities" list on detail pages. */
  capabilities?: string[];
  /** One highlighted claim shown with the capabilities, e.g. "100% Redwood Compatible". */
  highlight?: string;
  /** Publication date (ISO) and display label, for insights. */
  date?: string;
  dateLabel?: string;
  /** Body text. An entry with no sections has no detail page (index only). */
  sections: { title?: string; text: string }[];
};

export type Collection = { title: string; description: string; eyebrow?: string; entries: Entry[] };

/** Entries that have body text get a detail page; the rest are listed on the index only. */
export const hasDetailPage = (entry: Entry) => entry.sections.length > 0;

export const collections = {
  /**
   * Services: from https://cloudvan-ui.onrender.com/services (owner instruction, 2026-11-20).
   * [CONTENT_PENDING: owner to confirm the "99.98% Calculation Accuracy" claim before launch.]
   */
  services: {
    title: "Precision-engineered cloud architecture.",
    eyebrow: "Enterprise Oracle practice",
    description: "Comprehensive enterprise solutions tailored exclusively for Oracle Fusion HCM Cloud.",
    entries: [
      {
        slug: "core-hr",
        label: "Module 01",
        title: "Core HR & Global Human Resources",
        shortTitle: "Core HR & Global Workforce",
        description:
          "Architect a single source of truth for global workforce structures, person models, and automated employee journeys.",
        sections: [
          {
            text: "Oracle Fusion Cloud Core HR allows organizations to manage their global workforce from hire to retire with unparalleled clarity. Our certified functional consultants configure robust enterprise structures, position trees, and compliance rules. We ensure seamless employee and manager self-service, localized compliance across international borders, and integrated guided journeys that simplify everyday HR interactions.",
          },
        ],
        capabilities: [
          "Global Workforce Structures",
          "Position & Organization Trees",
          "Employee & Manager Self-Service",
          "Guided Journeys & Onboarding",
          "Health & Safety Incidents",
          "Workforce Predictions & Modeling",
        ],
        highlight: "100% Redwood Compatible",
      },
      {
        slug: "payroll",
        label: "Module 02",
        title: "Oracle Fusion Payroll & Compensation",
        shortTitle: "Payroll & Compensation",
        description:
          "Automate localized multi-country payroll calculations, retroactive processing, and strategic total compensation.",
        sections: [
          {
            text: "Ensure accurate, on-time, and fully compliant compensation for your workforce with Oracle Fusion Global Payroll. We design complex Fast Formulas, setup retroactive pay processes, and integrate seamlessly with third-party banking networks. Our compensation experts tailor merit cycles, bonus distribution, and salary basis architectures to retain top performers.",
          },
        ],
        capabilities: [
          "Global Payroll Processing",
          "Fast Formulas Engineering",
          "Retroactive Pay Processing",
          "Salary Basis & Merit Review Cycles",
          "Total Compensation Statements",
          "Costing & GL Journal Mapping",
        ],
        highlight: "99.98% Calculation Accuracy",
      },
      {
        slug: "time-and-absence",
        label: "Module 03",
        title: "Time & Labor and Absence Management",
        shortTitle: "Time & Absence Management",
        description:
          "Streamline shift scheduling, multi-tier approvals, complex leave accruals, and regulatory compliance.",
        sections: [
          {
            text: "Manage diverse employee schedules, attendance capture, and localized leave rules effortlessly. We configure customized time card layouts, rule templates, and accrual plans tailored to collective bargaining agreements or regional statutory regulations. Integrated approval workflows and delegation matrices ensure management decisions remain frictionless.",
          },
        ],
        capabilities: [
          "Custom Time Card Layouts",
          "Time Entry Validation Rule Sets",
          "Accrual & Compensatory Plans",
          "Leave Donation Schemes",
          "Shift Roster Generation",
          "Manager Delegation Approvals",
        ],
        highlight: "Automated Shift Roster Sync",
      },
      {
        slug: "talent",
        label: "Module 04",
        title: "Talent Management & Recruiting (ORC)",
        shortTitle: "Talent & Recruiting (ORC)",
        description:
          "Attract high-caliber talent, align employee objectives, and cultivate future leaders with intelligent HCM.",
        sections: [
          {
            text: "From candidate sourcing with Oracle Recruiting Cloud (ORC) to goal alignment and succession planning, we build interconnected talent ecosystems. Foster employee growth with continuous feedback, AI-assisted candidate matching, talent review calibration meetings, and integrated Oracle Learning Cloud courses.",
          },
        ],
        capabilities: [
          "Oracle Recruiting Cloud (ORC)",
          "Automated Candidate Screening",
          "Continuous Goal Management",
          "Annual & Mid-Year Performance",
          "Talent Review & 9-Box Calibration",
          "Succession & Learning Paths",
        ],
        highlight: "AI-Powered Candidate Match",
      },
      {
        slug: "redwood",
        label: "Module 05",
        title: "Redwood UI & Visual Builder Studio (VBS)",
        shortTitle: "Redwood UI & VBS Extensions",
        description:
          "Customize and elevate your Oracle HCM user interface using Redwood design standards and VBS business rules.",
        sections: [
          {
            text: "Transform your user experience with Oracle Redwood UI. Our technical team leverages Oracle Visual Builder Studio (VBS) to build bespoke page extensions, configure Express & Advanced Business Rules, and create intuitive guided workflows that fit your exact corporate identity while maintaining 100% upgrade safety.",
          },
        ],
        capabilities: [
          "VBS Page Extensions",
          "Express & Advanced Business Rules",
          "Custom Fields & Dynamic Layouts",
          "Guided Journeys Personalization",
          "JavaScript Action Chains",
          "Zero Upgrade-Impact Extensibility",
        ],
        highlight: "Sub-Second Page Telemetry",
      },
      {
        slug: "integrations",
        label: "Module 06",
        title: "HCM Integrations & BI Reporting",
        shortTitle: "HDL & BI Reporting",
        description:
          "Execute robust data migrations, automated outbound extracts, and actionable enterprise BI analytics.",
        sections: [
          {
            text: "Bridge Oracle Fusion HCM with your entire IT landscape. We engineer high-throughput data loads via HCM Data Loader (HDL/HSDL), automated payroll and benefits outbound files using HCM Extracts, real-time REST API orchestrations via OIC, and executive dashboards with OTBI & BI Publisher.",
          },
        ],
        capabilities: [
          "HCM Data Loader (HDL/HSDL) Scripts",
          "Inbound & Outbound HCM Extracts",
          "Oracle Integration Cloud (OIC) Flows",
          "Real-Time REST & SOAP Services",
          "OTBI Subject Area Analytics",
          "Pixel-Perfect BI Publisher Reports",
        ],
        highlight: "Real-Time HDL & OIC Pipeline",
      },
    ],
  },
  industries: {
    title: "Industries",
    description: "A system only makes sense in the context of the people, rules and physical constraints around it.",
    entries: [
      {
        slug: "manufacturing",
        title: "Manufacturing",
        description: "Plan workforce changes across plants and shifts.",
        sections: [
          {
            title: "Plant transfers",
            text: "Map how a transfer changes reporting lines, work location and payroll inputs. Validate effective dates with both sites.",
          },
        ],
      },
      {
        slug: "financial-services",
        title: "Financial services",
        description: "Design traceable approval paths for sensitive workforce changes.",
        sections: [
          {
            title: "Access reviews",
            text: "Separate HR transaction entry from approval. Review representative roles with compliance teams before rollout.",
          },
        ],
      },
      {
        slug: "retail-and-distribution",
        title: "Retail and distribution",
        description: "Support hiring and staff movements across store and distribution networks.",
        sections: [
          {
            title: "Seasonal hiring",
            text: "Test a hiring wave from intake to a valid assignment, including location, manager and start date.",
          },
        ],
      },
    ],
  },
  "case-studies": {
    title: "Case studies",
    description: "Illustrative project scenarios showing how an engagement could unfold.",
    entries: [
      {
        slug: "global-hr-payroll-consolidation",
        title: "Global HR & Payroll Consolidation",
        description: "Standardizing HR and payroll across multiple countries using Oracle Fusion HCM.",
        sections: [
          {
            title: "The scenario",
            text: "A manufacturer runs separate HR and payroll tools in each country. The team designs one Core HR model, then brings each country's payroll onto Oracle Fusion HCM in planned waves.",
          },
          {
            title: "The approach",
            text: "Each wave runs parallel payrolls against the legacy results, logs every difference and signs off country by country before the old system is switched off.",
          },
        ],
      },
      {
        slug: "talent-transformation-global-workforce",
        title: "Talent Transformation for a Global Workforce",
        description: "Modernizing talent processes, performance and succession planning with Oracle Fusion HCM.",
        sections: [
          {
            title: "The scenario",
            text: "A logistics group with shore and fleet staff in several countries replaces spreadsheet reviews with Oracle Talent Management: one goal, performance and succession cycle for everyone.",
          },
          {
            title: "The approach",
            text: "The team pilots the cycle with one region, adjusts the review forms with line managers and then rolls it out with talent profiles that succession plans can draw on.",
          },
        ],
      },
      {
        slug: "workforce-modernization-complex-industry",
        title: "Workforce Modernization in a Complex Industry",
        description: "Unifying HR, time & absence and reporting to improve workforce visibility and compliance.",
        sections: [
          {
            title: "The scenario",
            text: "An oil and gas operator tracks rotations, offshore shifts and absences in local tools. The team brings them into Oracle Time and Labor and Absence Management on one Core HR record.",
          },
          {
            title: "The approach",
            text: "Rotation patterns are modelled first, then tested against real rosters. Shared OTBI dashboards give HR and operations the same view of who is on site and who is due back.",
          },
        ],
      },
      {
        slug: "planning-a-global-hcm-rollout",
        title: "Planning a global HCM rollout",
        description: "An illustrative rollout spanning HR teams in multiple locations.",
        sections: [
          {
            title: "The scenario",
            text: "A project team maps local approval requirements before loading worker assignments. A pilot group rehearses transfers and checks who can see each record.",
          },
        ],
      },
      {
        slug: "reconciling-worker-records",
        title: "Reconciling worker records",
        description: "An illustrative migration from local HR records to shared worker definitions.",
        sections: [
          {
            title: "The scenario",
            text: "A team compares employee and assignment identifiers before migration, logs exceptions and asks local HR owners to resolve discrepancies.",
          },
        ],
      },
    ],
  },
  /**
   * Insights: titles and summaries for the last three entries are from
   * https://cloudvan-ui.onrender.com/insights (owner instruction, 2026-11-20); the first three and
   * the migration title follow the approved Insights mockup (2026-11-28). Article text lives in
   * content/insight-articles.ts (DRAFT: needs owner approval). Order = Insights page order.
   */
  insights: {
    title: "Latest insights",
    description: "Industry trends, Oracle updates, and technical deep-dives.",
    entries: [
      {
        slug: "whats-next-for-oracle-fusion-hcm",
        date: "2026-10-20",
        dateLabel: "October 20, 2026",
        title: "What’s Next for Oracle Fusion HCM?",
        description:
          "Key trends, new capabilities, and innovation themes shaping the next phase of Oracle Fusion HCM.",
        sections: insightArticles["whats-next-for-oracle-fusion-hcm"] ?? [],
      },
      {
        slug: "designing-a-scalable-fusion-hcm-architecture",
        date: "2026-10-12",
        dateLabel: "October 12, 2026",
        title: "Designing a Scalable Fusion HCM Architecture",
        description:
          "How to structure enterprise, legal entity, security and integration design so Oracle Fusion HCM keeps scaling as the organization grows.",
        sections: insightArticles["designing-a-scalable-fusion-hcm-architecture"] ?? [],
      },
      {
        slug: "migrating-legacy-hrms-to-oracle-fusion-hcm",
        date: "2026-09-28",
        dateLabel: "September 28, 2026",
        title: "A Practical Roadmap for Migrating to Fusion HCM",
        description:
          "A comprehensive roadmap for enterprises transitioning from on-premise PeopleSoft / EBS HRMS systems to modern Oracle Cloud HCM.",
        sections: insightArticles["migrating-legacy-hrms-to-oracle-fusion-hcm"] ?? [],
      },
      {
        slug: "top-oracle-fusion-hcm-trends-2027",
        date: "2026-10-05",
        dateLabel: "October 5, 2026",
        title: "Top Oracle Fusion HCM Trends to Watch in 2027",
        description:
          "The workforce, AI and employee-experience trends HR and IT leaders should plan for in their Oracle Fusion HCM roadmap.",
        sections: insightArticles["top-oracle-fusion-hcm-trends-2027"] ?? [],
      },
      {
        slug: "maximizing-roi-with-oracle-fusion-hcm",
        date: "2026-10-12",
        dateLabel: "October 12, 2026",
        title: "Maximizing ROI with Oracle Fusion HCM",
        description:
          "Discover proven strategies to optimize your human capital management deployment for long-term scalability and user adoption.",
        sections: insightArticles["maximizing-roi-with-oracle-fusion-hcm"] ?? [],
      },
      {
        slug: "modernizing-employee-journeys-with-redwood-ui",
        date: "2026-09-15",
        dateLabel: "September 15, 2026",
        title: "Modernizing Employee Journeys with Redwood UI",
        description:
          "How Oracle Redwood UI and Visual Builder Studio enable streamlined employee self-service and personalized workforce experiences.",
        sections: insightArticles["modernizing-employee-journeys-with-redwood-ui"] ?? [],
      },
    ],
  },
} satisfies Record<string, Collection>;


export const collectionLabels = {
  outputLabel: "Output",
  exploreAction: "Explore",
  allServices: "All services",
  allIndustries: "All industries",
  allCaseStudies: "All case studies",
  allInsights: "All insights",
  otherServicesTitle: "Other services",
  otherIndustriesTitle: "Other industries",
  otherCaseStudiesTitle: "Other case studies",
  otherInsightsTitle: "Other insights",
  /** Services detail pages (wording from the onrender services page). */
  capabilitiesTitle: "Key capabilities",
  jumpToLabel: "Jump to",
  consultCta: "Consult with our experts",
  /** Badge shown on every case study (plan §8.1: keep the illustrative label visible). */
  illustrativeBadge: "Illustrative",
  /** From the existing staging site's Terms page ("Illustrative material"). */
  illustrativeNote:
    "Case studies describe fictional scenarios for discussion. They do not identify actual customers or report measured outcomes.",
  inquiry: {
    eyebrow: "Inquiry",
    // DRAFT: needs owner approval before launch.
    title: "Discuss this with our team",
    text: home.contact.text,
    cta: home.contact.cta,
  },
} as const;

/**
 * Case studies index (approved mockup, 2026-11-28). The hero stats reuse home.trustStrip so the
 * numbers stay in one place. Card metrics describe each illustrative scenario's scope only, never
 * measured outcomes (see collectionLabels.illustrativeNote). `studies` matches collection slugs.
 */
export const caseStudiesPage = {
  eyebrow: "Case studies",
  // Mockup said "Real Transformation"; the scenarios are illustrative, so the headline makes no claim of real engagements.
  titleWhite: "Enterprise Transformation",
  titleJoin: "with",
  titleAccent: "Oracle Fusion HCM",
  lead: "Illustrative engagements across industries, showing how Oracle Fusion HCM standardizes HR, payroll and talent at enterprise scale.",
  statsLabel: "Cloud Vantage at a glance",
  filtersLabel: "Filter case studies by module",
  filters: [
    { id: "all", label: "All Case Studies", icon: "grid" },
    { id: "core-hr", label: "Core HR", icon: "people" },
    { id: "talent", label: "Talent", icon: "layers" },
    { id: "time-absence", label: "Time & Absence", icon: "calendar" },
    { id: "payroll", label: "Payroll", icon: "coins" },
    { id: "transformation", label: "Transformation", icon: "gear" },
  ],
  industryLabel: "Industry:",
  industries: [
    { id: "all", label: "All Industries" },
    { id: "manufacturing", label: "Manufacturing" },
    { id: "logistics", label: "Logistics & Shipping" },
    { id: "energy", label: "Oil & Gas" },
    { id: "multi", label: "Multi-industry" },
  ],
  viewCta: "View Case Study",
  slidesLabel: "Case study slides",
  slideLabel: "Show case studies from",
  empty: "No case studies match these filters yet.",
  /** Screen-reader announcement after a filter change; "{n}" = number shown. */
  results: "Case studies shown: {n}",
  reset: "Show all case studies",
  studies: [
    {
      slug: "global-hr-payroll-consolidation", industry: "manufacturing", icon: "factory", image: "manufacturing",
      modules: ["core-hr", "payroll", "transformation"],
      metrics: [
        { icon: "people", value: "18,000+", label: "Employees" },
        { icon: "globe", value: "6", label: "Countries" },
        { icon: "chart", value: "3", label: "Rollout Waves" },
      ],
    },
    {
      slug: "talent-transformation-global-workforce", industry: "logistics", icon: "ship", image: "logistics",
      modules: ["talent", "transformation"],
      metrics: [
        { icon: "people", value: "12,000+", label: "Employees" },
        { icon: "globe", value: "8", label: "Countries" },
        { icon: "chart", value: "4", label: "Talent Modules" },
      ],
    },
    {
      slug: "workforce-modernization-complex-industry", industry: "energy", icon: "rig", image: "energy",
      modules: ["core-hr", "time-absence", "transformation"],
      metrics: [
        { icon: "people", value: "7,500+", label: "Employees" },
        { icon: "globe", value: "4", label: "Regions" },
        { icon: "chart", value: "24/7", label: "Shift Operations" },
      ],
    },
    {
      slug: "planning-a-global-hcm-rollout", industry: "multi", icon: "globe", image: "rollout",
      modules: ["core-hr", "transformation"],
      metrics: [
        { icon: "people", value: "Pilot", label: "First Wave" },
        { icon: "globe", value: "Multi", label: "Locations" },
        { icon: "chart", value: "Phased", label: "Rollout" },
      ],
    },
    {
      slug: "reconciling-worker-records", industry: "multi", icon: "layers", image: "migration",
      modules: ["core-hr", "transformation"],
      metrics: [
        { icon: "people", value: "Worker", label: "Records" },
        { icon: "globe", value: "Local", label: "HR Sources" },
        { icon: "chart", value: "Logged", label: "Exceptions" },
      ],
    },
  ],
};

/**
 * Insights index (approved mockup, 2026-11-28). `posts` adds the page-only data (topic, art) to
 * collections.insights by slug. Read times are computed from the article text, never typed in.
 */
export const insightsPage = {
  eyebrow: "Insights & Perspectives",
  titleBefore: "Enterprise",
  titleAccent: "Insights",
  titleAfter: "& Deep Dives",
  lead: "Trends, architecture, migration, and product innovation for Oracle Fusion HCM—practical insights to modernize HR, drive adoption, and create lasting business impact.",
  topicsLabel: "Filter insights by topic",
  topics: [
    { id: "all", label: "All insights" },
    { id: "trends", label: "Trends" },
    { id: "architecture", label: "Architecture" },
    { id: "migration", label: "Migration" },
    { id: "innovation", label: "Innovation" },
  ],
  featuredSlug: "whats-next-for-oracle-fusion-hcm",
  featuredLabel: "Featured insight",
  featuredTopic: "Product innovation",
  readCta: "Read the deep dive",
  /** "{n}" is replaced with the computed minutes. */
  readTime: "{n} min read",
  publishedLabel: "Published",
  readTimeLabel: "Reading time",
  latestTitle: "Latest Insights",
  latestLead: "In-depth articles, expert perspectives, and practical guidance on Oracle Fusion HCM.",
  prevLabel: "Previous insights",
  nextLabel: "Next insights",
  empty: "No insights on this topic yet.",
  /** Screen-reader announcement after a topic change; "{n}" = number shown. */
  results: "Insights shown: {n}",
  posts: [
    { slug: "whats-next-for-oracle-fusion-hcm", topic: "innovation", image: "featured-tiles" },
    { slug: "designing-a-scalable-fusion-hcm-architecture", topic: "architecture", image: "architecture" },
    { slug: "migrating-legacy-hrms-to-oracle-fusion-hcm", topic: "migration", image: "migration" },
    { slug: "top-oracle-fusion-hcm-trends-2027", topic: "trends", image: "trends" },
    { slug: "maximizing-roi-with-oracle-fusion-hcm", topic: "trends", image: "roi" },
    { slug: "modernizing-employee-journeys-with-redwood-ui", topic: "innovation", image: "redwood" },
  ],
  subscribe: {
    title: "Stay Ahead with Fusion HCM Insights",
    text: "Get the latest trends, product updates, and thought leadership—delivered to your inbox.",
    explore: "Explore case studies",
    cta: "Subscribe to updates",
  },
};

/**
 * Careers page (approved mockup, 2026-11-28). Roles, the apply form and offices come from `careers`
 * and `offices`; this holds the page's own copy. Category keys match careers.openings.
 */
export const careersPage = {
  eyebrow: "Careers at Cloud Vantage",
  titleWhite: "Build Your Career in",
  titleAccent: "Oracle Fusion HCM.",
  lead: "Innovate, grow, and make an impact with a global team of Oracle Fusion HCM experts, Redwood UI specialists, and cloud talent.",
  exploreCta: "Explore open positions",
  lifeCta: "Life at Cloud Vantage",
  hubsTitle: "Our Delivery Hubs",
  /** Hub buttons filter the open positions to that city; "{city}" is replaced. */
  hubAction: "Show open positions in {city}",
  whyEyebrow: "Why join us",
  whyTitle: "A great place to",
  whyAccent: "learn, innovate and grow.",
  perks: [
    { art: "globe", icon: "globe", title: "Global Delivery", text: "Work on enterprise HCM programs for leading organizations across regions." },
    { art: "layers", icon: "layers", title: "Technical Growth", text: "Continuously build expertise in Oracle Fusion HCM, integrations, AI, and cloud technologies." },
    { art: "panel", icon: "grid", title: "Redwood UI Innovation", text: "Be at the forefront of modern employee experiences with Oracle Redwood UI & VBS." },
    // [CONTENT_PENDING: owner to confirm the hybrid / flexible working policy before launch.]
    { art: "wave", icon: "people", title: "Flexible Collaboration", text: "A people-first culture with hybrid ways of working, support, and work-life balance." },
  ],
  rolesEyebrow: "Open positions",
  rolesTitleStart: "Explore",
  rolesAccent: "opportunities",
  rolesTitleEnd: "with us.",
  rolesLead: "Find roles that match your skills and career goals in Oracle Fusion HCM and related technologies.",
  search: "Search roles or cities",
  allRoles: "All roles",
  categories: { Functional: "Functional", Technical: "Technical", "Redwood UI": "Redwood UI" },
  roleIcons: { "senior-hcm-functional-consultant": "people", "hcm-technical-developer": "code", "redwood-vbs-specialist": "layers", "orc-talent-specialist": "person" },
  locationLabel: "Location",
  typeLabel: "Employment type",
  empty: "No matching roles. Try another city or role.",
  /** Screen-reader announcement after a search/filter change; "{n}" = number shown. */
  results: "Roles shown: {n}",
  resultsFor: "Roles shown for {q}: {n}",
  journeyEyebrow: "Our recruitment journey",
  journeyTitle: "From application",
  journeyAccent: "to onboarding.",
  journeyLead: "A transparent, people-friendly hiring experience.",
  steps: [
    { icon: "doc", title: "Apply", text: "Submit your application for the desired role." },
    { icon: "search", title: "Screen", text: "Our talent team reviews your profile." },
    { icon: "people", title: "Interview", text: "Technical and functional discussions with our experts." },
    { icon: "handshake", title: "Offer", text: "Receive and review your offer." },
    { icon: "rocket", title: "Onboard & Grow", text: "Join the team and accelerate your career with us." },
  ],
  ask: {
    title: "Ask about careers",
    text: "Have questions about a role, the hiring process, or life at Cloud Vantage? Our recruitment team is here to help.",
    emailLabel: "Email",
    phoneLabel: "Phone",
    hoursLabel: "Hours",
    // [CONTENT_PENDING: owner to confirm the recruitment team's hours before launch.]
    hours: "Mon – Fri, 9:00 AM – 6:00 PM IST",
    cta: "Contact Recruitment Team",
  },
};

/**
 * About page (approved mockup, 2026-11-28). Values, story text, leaders, FAQ and stats reuse
 * `about`, `leaders` and `home.trustStrip`. Mockup items that would be new factual claims were
 * replaced with existing facts: locations (Middle East & USA clients, Chennai & Madurai delivery),
 * the stats band, and the "Watch overview" video, which does not exist.
 */
export const aboutPage = {
  eyebrow: "About Cloud Vantage",
  titleWhite: "A Partner for Your",
  titleAccent: "Oracle Fusion HCM Journey",
  lead: "A specialized Oracle Fusion HCM consulting company delivering enterprise HR transformation for clients in the Middle East and USA, with delivery centres in Chennai and Madurai, India.",
  storyCta: "Our Story",
  teamCta: "Meet the Team",
  // [CONTENT_PENDING: owner to approve these shorter vision/mission lines (mockup wording); the originals are about.drivingForce.]
  vision: { title: "Our", accent: "Vision", text: "To be a globally preferred Oracle Fusion HCM partner, creating people-centric digital workplaces." },
  mission: { title: "Our", accent: "Mission", text: "To empower organizations with innovative, reliable and scalable Oracle HCM solutions that drive business value and employee success." },
  valuesTitle: "Our",
  valuesAccent: "Values",
  /** Icon per about.values item, same order (Innovation, Integrity, Excellence, Client-Centricity). */
  valueIcons: ["bolt", "handshake", "shield", "people"],
  storyEyebrow: "Our story",
  storyTitle: "A Journey of",
  storyAccent: "Growth & Trust",
  storyLead: "Dedicated exclusively to Oracle Fusion HCM, we build long-term partnerships on expertise, transparency and a commitment to customer success.",
  storyMore: "Read our full story",
  timelineLabel: "Who we are",
  // Facts from about.story / home.why / offices, shown as an unordered set (no dates, no claimed order).
  // [CONTENT_PENDING: if the owner supplies dated milestones (the mockup showed 2006-2026), switch back to a dated timeline.]
  milestones: [
    { icon: "sprout", label: "Founded", text: "Founded by industry veterans." },
    { icon: "people", label: "India delivery", text: "Registered office and delivery centres in Madurai and Chennai." },
    { icon: "cloud", label: "Fusion HCM focus", text: "Dedicated exclusively to Oracle Fusion HCM." },
    { icon: "globe", label: "Global reach", text: "Clients across the Middle East and USA." },
    { icon: "rocket", label: "Today", text: "A trusted Oracle Fusion HCM partner for enterprise HR teams." },
  ],
  capsEyebrow: "What we do",
  capsTitle: "Our Capabilities",
  capsLead: "End-to-end Oracle Fusion HCM expertise to plan, implement, extend and support your HR transformation.",
  capabilities: [
    { image: "cap-consulting", title: "Consulting & Strategy", text: "Assess, plan and define the right HCM roadmap." },
    { image: "cap-implementation", title: "Implementation", text: "Configure, build and deploy Oracle HCM." },
    { image: "cap-integration", title: "Integration & Data", text: "Seamless integrations and secure data migration." },
    { image: "cap-support", title: "Managed Support", text: "Ongoing enhancements and production support." },
  ],
  leadEyebrow: "Our leadership",
  leadTitle: "The People",
  leadAccent: "Behind the Impact",
  leadLead: "Experienced leaders driving our vision, strategy and delivery excellence.",
  statsLabel: "Cloud Vantage in numbers",
  ctaTitle: "Let’s Build the Next Chapter Together",
  ctaButton: "Contact Us",
};

export const contactPage = {
  // Title and intro from https://cloudvan-ui.onrender.com/contact (owner instruction, 2026-11-20).
  title: "Contact us",
  description: "Let's discuss how our Oracle Fusion HCM expertise can transform your organization.",
  eyebrow: brand.partnerLabel,
  heading: home.contact.title,
  directContact: {
    title: "Direct contact",
    // DRAFT: needs owner approval before launch.
    subtitle: "Email or call us directly.",
    emailLabel: "Email",
    phoneLabel: "Phone",
    officesTitle: "Delivery & development centers",
  },
  privacyNoticeVersion: "2026-11",
  // Values go to the inquiry API, which accepts at most 40 characters, so use the short titles.
  inquiryTypes: [
    { value: "Implementation", label: "New implementation" },
    { value: "Enhancement", label: "Enhancement to an existing system" },
    { value: "Support", label: "Support and maintenance" },
    { value: "Something else", label: "Something else" },
  ],
  form: {
    heading: "Send an inquiry",
    instructions: "Fields marked required must be completed.",
    noscript: {
      message: "This form requires JavaScript to submit. Please contact us directly by email or phone:",
    },
    inquiryType: {
      label: "Inquiry type",
      placeholder: "Choose an inquiry type",
      errorRequired: "Please select an inquiry type.",
    },
    fullName: {
      label: "Full name",
      errorRequired: "Please enter your full name.",
      errorMaxLength: "Full name must be 150 characters or fewer.",
    },
    email: {
      label: "Work email",
      errorRequired: "Please enter your email address.",
      errorInvalid: "Please enter a valid email address.",
      errorMaxLength: "Email must be 254 characters or fewer.",
    },
    phone: {
      label: "Phone number",
      optional: "(optional)",
      errorMaxLength: "Phone number must be 32 characters or fewer.",
    },
    company: {
      label: "Company",
      optional: "(optional)",
      errorMaxLength: "Company must be 150 characters or fewer.",
    },
    message: {
      label: "How can we help?",
      errorRequired: "Please enter your message.",
      errorMaxLength: "Message must be 5000 characters or fewer.",
    },
    privacyAccepted: {
      labelPrefix: "I accept the",
      privacyLinkText: "privacy policy",
      // DRAFT: legal/owner approval required.
      labelSuffix: "and consent to Cloud Vantage Solutions processing my details to respond to this inquiry.",
      errorRequired: "You must accept the privacy policy to submit an inquiry.",
    },
    marketingConsent: {
      // DRAFT: legal/owner approval required.
      label: "I would like to receive occasional Oracle Fusion HCM updates and insights.",
      optional: "(optional)",
    },
    honeypot: {
      label: "Leave this field empty",
    },
    submitButton: "Send inquiry",
    submittingButton: "Sending…",
    errorSummaryTitle: "There is a problem with your submission",
    errorSummaryDescription: "Please correct the errors below and submit again:",
    receipt: {
      title: "Inquiry received",
      // DRAFT: needs owner approval before launch.
      message: "Thank you. We will reply to the email address you provided.",
      referenceLabel: "Reference ID",
      referenceNote: "Keep this reference for any follow-up regarding your project.",
      testModeLabel: "Notice:",
      testModeNote: "Test mode: this inquiry was not sent.",
      resetButton: "Send another inquiry",
    },
    retry: {
      title: "Unable to send inquiry",
      message: `We couldn’t send your inquiry. Your details are kept below — please try again, or email ${brand.email} or call ${brand.phone}.`,
    },
  },
} as const;



/**
 * Legal and policy pages (Stage 7).
 * Text is adapted from the existing staging site's sample notices, which were
 * themselves marked [CONTENT_PENDING]. `approved: false` shows a visible
 * "Draft for review" label. Set it to true ONLY after legal/owner sign-off.
 */
export type LegalSection = { title: string; paragraphs: string[] };
export type LegalPageContent = {
  title: string;
  description: string;
  approved: boolean;
  version?: string;
  sections: LegalSection[];
  cta?: NavItem;
};

export const legalLabels = {
  eyebrow: "Policies",
  draftBadge: "Draft for review",
  draftNote:
    "This page is a draft and has not yet been approved. It will be reviewed by the site owner before public launch.",
  versionLabel: "Notice version",
} as const;

export const legalPages = {
  privacy: {
    title: "Privacy notice",
    description: "How the inquiry form collects and uses information.",
    approved: false,
    version: contactPage.privacyNoticeVersion,
    sections: [
      {
        title: "Information in your inquiry",
        paragraphs: [
          "The form asks for your name, email, inquiry type and message. Phone and company are optional. Please leave sensitive personal information out of your message.",
        ],
      },
      {
        title: "How an inquiry is used",
        paragraphs: [
          "The inquiry service stores your submission and sends a notification for follow-up. It also records your consent choices, the notice version and, when present, the source page and campaign tags.",
        ],
      },
      {
        title: "Your choices",
        paragraphs: [
          "Marketing consent is optional. You can ask about your information or withdraw marketing consent through the contact form. Include your inquiry reference when available.",
        ],
      },
    ],
    cta: { label: `Contact ${brand.name}`, href: "/contact" },
  },
  terms: {
    title: "Terms of use",
    description: `Conditions for using the ${brand.name} website.`,
    approved: false,
    sections: [
      {
        title: "Using the site",
        paragraphs: [
          `This site provides general information about ${brand.name} and its services. Project scope, deliverables and commercial terms require a separate agreement.`,
        ],
      },
      {
        title: "Illustrative material",
        paragraphs: [collectionLabels.illustrativeNote],
      },
      {
        title: "External opportunities",
        paragraphs: [
          "When available, the careers link opens a separate recruitment service. Review its terms before submitting an application.",
        ],
      },
    ],
  },
  accessibility: {
    title: "Accessibility",
    description: "How to navigate this site and report a barrier.",
    approved: false,
    sections: [
      {
        title: "Navigating the site",
        paragraphs: [
          "Use the skip link to move directly to the main content. Menus and form controls support keyboard navigation. Page content remains readable with reduced motion enabled.",
        ],
      },
      {
        title: "Reporting a barrier",
        paragraphs: [
          "If a page is difficult to use, tell us which page you visited, what you were trying to do and what happened. Include your browser or assistive technology if you wish.",
        ],
      },
    ],
    cta: { label: "Report an accessibility issue", href: "/contact" },
  },
} satisfies Record<string, LegalPageContent>;

/**
 * Motion copy and configuration tokens ("Your People. One Connected Record.").
 * All user-facing motion labels live here; no hardcoded sentences in components.
 * The Stage 10 sky, time-of-day clock and industries marquee were retired in Phase 1
 * (owner-approved plan, 2026-11-21).
 */
export const motion = {
  pinnedStack: {
    progressLabel: "Why Cloud Vantage pillars progress",
  },
  receipt: {
    successIcon: "Inquiry received successfully",
  },
} as const;

/**
 * Interface strings that used to be hardcoded in components (i18n, 2026-11-26).
 * Arabic overrides live in content/site.ar.ts; components read both through getSite().
 */
export const ui = {
  skipToContent: "Skip to content",
  homeLinkLabel: "Cloud Vantage Solutions home",
  nav: {
    primaryLabel: "Primary",
    mobileLabel: "Mobile",
    footerLabel: "Footer",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    menu: "Menu",
    openSubmenu: "Open {label} menu",
    closeSubmenu: "Close {label} menu",
    allLabel: "View all {label}",
  },
  search: {
    openLabel: "Search website",
    title: "Search Cloud Vantage",
    placeholder: "Search services, industries, insights, or pages…",
    closeLabel: "Close search",
    noResults: "No matching pages found. Try searching for Payroll, Core HR, Recruiting, or Contact.",
    clearLabel: "Clear search",
    resultsCount: "{count} results",
    categories: {
      pages: "Pages",
      services: "Expertise & Services",
      industries: "Industries",
      insights: "Insights",
    },
  },
  language: {
    /** Shown on the toggle: the language you switch TO, written in that language. */
    switchText: "العربية",
    /** Screen-reader text after the visible label (the accessible name must contain the visible text). */
    switchLabel: "Switch the website to Arabic",
  },
  footer: {
    socialLabel: "Connect with us on social media",
    officesTitle: "Offices",
    exploreTitle: "Explore",
    rights: "All rights reserved.",
    blurb: "An Oracle Partner helping enterprises modernize HR with Oracle Fusion HCM Cloud.",
    quickLinksTitle: "Quick Links",
    companyTitle: "Company",
    resourcesTitle: "Resources",
    connectTitle: "Stay Connected",
    articles: "Articles & Insights",
    clientStories: "Client Stories",
  },
  notFound: {
    title: "We couldn’t find that page",
    text: "The link may be out of date, or the page hasn’t been published yet.",
    home: "Back to home",
    contact: "Contact us",
  },
  contactOptionsLabel: "Contact options",
  /** Inquiry form retry sentence: "… email X or call Y." */
  contactRetry: {
    email: "email",
    or: "or",
    call: "call",
    sendFailed: "We couldn’t send your inquiry. Your details are kept below — please try again, or",
    keyFailed: "We couldn’t securely generate an inquiry key in this browser. Your details are kept below — please try again, or",
  },
  /** Contact form "Interested in" (service interest, separate from the inquiry type). */
  contactInterest: { label: "Interested in", none: "Not sure yet" },
  /** Navbar live astro clock (components/live-clock.tsx). */
  clock: {
    open: "Show local time, sunrise and moonrise",
    title: "Local time",
    zones: "Time zone",
    india: "India",
    qatar: "Qatar",
    shortZone: { india: "India (IST)", qatar: "Qatar (GMT+3)" },
    sunrise: "Sunrise",
    sunset: "Sunset",
    moonrise: "Moonrise",
    moonset: "Moonset",
    none: "—",
    /** Shown when the sun or moon doesn't rise/set on the selected local date. */
    unavailable: "Not today",
    close: "Close",
  },
  backToTop: "Back to top",
  /** readMoreAbout: accessible name, {name} = leader name; starts with the visible "Read more". */
  leaders: { readMore: "Read more", readMoreAbout: "Read more about {name}", viewProfile: "View Profile", viewProfileOf: "View Profile of {name}", closeProfile: "Close profile", linkedin: "View {name} on LinkedIn" },
  assistant: {
    launcher: "Ask Cloud Vantage",
    /** Accessible names start with the visible text (WCAG 2.5.3 label in name). */
    launcherOpenLabel: "Ask Cloud Vantage AI Assistant",
    launcherCloseLabel: "Close Ask Cloud Vantage",
    title: "Cloud Vantage Navigator",
    badge: "Site guide",
    close: "Close assistant",
    /** Answers come from this website's own content (lib/assistant/site-navigator.ts): no external AI service. */
    privacyBefore: "Answers come from this website only; your questions are not sent to any outside AI service. For a proposal, use our",
    privacyLink: "contact form",
    welcome:
      "Hello! I'm the Cloud Vantage Navigator. Ask me about our Oracle Fusion HCM services, industries, careers or offices, and I'll take you to the right page.",
    suggestionsTitle: "Suggested questions:",
    suggestions: [
      "What Oracle HCM services do you offer?",
      "Take me to the Payroll practice",
      "Where are your offices located?",
      "Are you currently hiring?",
    ],
    cardsLabel: "Suggested pages",
    thinking: "Thinking...",
    proposalPrompt: "Want our team to follow up?",
    inputPlaceholder: "Ask about Oracle HCM, payroll, services...",
    inputLabel: "Ask a question",
    send: "Send",
    sendLabel: "Send question",
    errorGeneric: "Something went wrong. Please try again, or visit our [Contact page](/contact).",
    lead: {
      open: "Share your details",
      title: "Talk to our team",
      intro: "Leave your details and our team will reply by email. This conversation is included so you don’t have to repeat yourself.",
      name: "Full name",
      email: "Work email",
      company: "Company (optional)",
      phone: "Phone (optional)",
      consentBefore: "I agree to the",
      consentLink: "privacy notice",
      consentAfter: "and to Cloud Vantage contacting me about this inquiry.",
      submit: "Send to the team",
      sending: "Sending…",
      cancel: "Back to chat",
      success: "Thank you. Our team has your details and this conversation, and will contact you by email.",
      error: "We couldn’t send your details. Please try again or use the contact page.",
      required: "Please enter your name, a valid email and accept the privacy notice.",
    },
  },
} as const;
