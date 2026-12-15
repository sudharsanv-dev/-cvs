/**
 * In-house site navigator ("Ask Cloud Vantage"). No external AI, no API keys, no network:
 * a keyword + fuzzy matcher over the site's own content (content/site.ts, site.ar.ts) that
 * answers in the site language and offers one-click navigation cards.
 *
 * Understands English, Tamil script, Tanglish ("payroll pathi sollu", "office enga iruku",
 * "cost evlo") and Arabic. Never invents prices, clients or promises: everything it says
 * comes from published site content.
 */
import { siteFor, type SiteContent } from "@/content";
import { hasDetailPage } from "@/content/site";
import type { OpeningsState } from "@/lib/careers-openings";
import type { Locale } from "@/lib/i18n";
import { industryTabs } from "@/lib/industries";

export type ActionCard = { title: string; route: string; description: string };
export type NavigatorReply = { reply: string; actionCards: ActionCard[]; intent: string };

type Built = { reply: string; cards: ActionCard[] };
type Intent = { id: string; keywords: string[]; build: () => Built };

// ---------------------------------------------------------------- text matching

/** Lower-case, strip Latin accents and Arabic diacritics, unify Arabic letter forms. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ْـ]/g, "") // tashkeel, tatweel
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

/** Arabic attached prefixes (al-, wa-, bi-, li-) so "الرواتب" / "والرواتب" match "رواتب". */
const stripArabicPrefix = (t: string) => t.replace(/^(وال|بال|لل|ال|و|ب|ل)(?=\p{L}{3,})/u, "");

function keywordScore(tokens: string[], query: string, keyword: string): number {
  const kw = normalize(keyword);
  if (!kw) return 0;
  if (kw.includes(" ")) return ` ${query} `.includes(` ${kw} `) ? 3 : 0;
  let best = 0;
  for (const token of tokens) {
    const bare = stripArabicPrefix(token);
    if (token === kw || bare === kw) return 2;
    if (kw.length >= 4 && (token.startsWith(kw) || bare.startsWith(kw))) best = Math.max(best, 2); // payrolls, salaries
    else if (kw.length >= 5 && token.length >= 4) {
      const d = levenshtein(token, kw);
      if (d === 1 || (kw.length >= 8 && d === 2)) best = Math.max(best, 1); // typos: "payrol", "integrtion"
    }
  }
  return best;
}

function score(query: string, keywords: string[]): number {
  const q = normalize(query);
  const tokens = q.split(" ").filter(Boolean);
  return keywords.reduce((sum, k) => sum + keywordScore(tokens, q, k), 0);
}

// ---------------------------------------------------------------- vocabulary

/** Extra words per service slug (English, Tanglish, Tamil script, Arabic). Titles are added automatically. */
const SERVICE_WORDS: Record<string, string[]> = {
  "core-hr": ["core hr", "hr", "workforce", "employee record", "employee records", "onboarding", "org structure", "global hr", "hr management", "பணியாளர்", "ஊழியர்", "الموارد البشرية", "موظفين", "الهيكل التنظيمي"],
  payroll: ["payroll", "salary", "salaries", "payslip", "pay slip", "compensation", "tax", "sambalam", "sambhalam", "payroll pathi", "சம்பளம்", "ஊதியம்", "رواتب", "الرواتب", "راتب", "تعويضات", "كشف الراتب"],
  "time-and-absence": ["absence", "leave", "leaves", "time tracking", "timesheet", "time card", "attendance", "shift", "shifts", "roster", "leave management", "lieu", "vidumurai", "விடுப்பு", "வருகை", "الحضور", "الاجازات", "اجازه", "الدوام", "المناوبات"],
  talent: ["talent", "recruiting", "recruitment", "hiring process", "performance", "goals", "learning", "appraisal", "succession", "orc", "المواهب", "التوظيف", "الاداء", "التعلم"],
  redwood: ["redwood", "user experience", "ux", "ui upgrade", "redwood migration", "modernize", "vbs", "visual builder", "ريدوود", "تجربه المستخدم", "الواجهه"],
  integrations: ["integration", "integrations", "api", "apis", "erp", "middleware", "data sync", "hdl", "hsdl", "fast formula", "otbi", "bi publisher", "extracts", "data migration", "oic", "التكامل", "الربط", "ترحيل البيانات", "التقارير"],
};

const WORDS = {
  services: ["services", "service", "offerings", "practices", "practice", "solutions", "what do you do", "what you do", "modules", "oracle hcm", "hcm", "fusion", "enna panreenga", "enna pannuvinga", "சேவைகள்", "خدمات", "الخدمات", "ماذا تقدمون"],
  industries: ["industries", "industry", "sector", "sectors", "domain", "vertical", "verticals", "துறை", "القطاعات", "قطاع", "الصناعات"],
  caseStudies: ["case study", "case studies", "portfolio", "client story", "client stories", "results", "success stories", "projects", "examples", "دراسات الحاله", "دراسه حاله", "مشاريع"],
  insights: ["insights", "insight", "blog", "articles", "article", "news", "whitepaper", "رؤي", "مقالات", "مقال", "مدونه"],
  careers: ["job", "jobs", "career", "careers", "hiring", "openings", "opening", "vacancy", "vacancies", "apply", "resume", "cv", "work with you", "join", "velai", "vela", "velai iruka", "வேலை", "பணி", "وظائف", "وظيفه", "توظيف", "التقديم", "فرص عمل"],
  leadership: ["leader", "leaders", "leadership", "director", "founder", "ceo", "management", "team", "who runs", "தலைவர்", "நிறுவனர்", "القياده", "المؤسس", "الفريق", "المدير"],
  offices: ["office", "offices", "location", "locations", "address", "where are you", "where is", "branch", "madurai", "chennai", "india", "visit", "enga iruku", "enga irukeenga", "office enga", "அலுவலகம்", "எங்கே", "முகவரி", "مكتب", "مكاتب", "العنوان", "اين", "موقع"],
  contact: ["contact", "talk to consultant", "consultant", "talk to someone", "call", "email", "phone", "number", "reach", "meeting", "demo", "hire you", "pesanum", "contact panna", "number kudunga", "தொடர்பு", "அழைக்க", "تواصل", "اتصل", "اتصال", "هاتف", "بريد"],
  pricing: ["price", "prices", "pricing", "cost", "costs", "charges", "fees", "fee", "rate", "rates", "budget", "quote", "quotation", "how much", "evlo", "evvalavu", "evlo aagum", "cost evlo", "விலை", "கட்டணம்", "எவ்வளவு", "سعر", "اسعار", "تكلفه", "كم", "عرض سعر"],
  about: ["about", "company", "who are you", "cloud vantage", "partner", "oracle partner", "history", "நிறுவனம்", "من انتم", "الشركه", "عن"],
  greeting: ["hi", "hello", "hey", "good morning", "good evening", "vanakkam", "namaste", "salaam", "வணக்கம்", "مرحبا", "السلام عليكم", "اهلا"],
  thanks: ["thanks", "thank you", "thx", "nandri", "நன்றி", "شكرا"],
};

// ---------------------------------------------------------------- replies

const T = {
  en: {
    explore: (name: string) => `Explore ${name}`,
    allServices: "View all Oracle HCM services",
    servicesReply: (names: string) => `We deliver Oracle Fusion HCM consulting across: ${names}. Pick one below or browse them all.`,
    highlights: "Highlights",
    industries: "View industries",
    industriesReply: (names: string) => `We work with organisations in ${names}.`,
    caseStudies: "Read case studies",
    caseStudiesReply: (titles: string) => `Our case studies include: ${titles}.`,
    insights: "Read our insights",
    insightsReply: (titles: string) => `Latest insights: ${titles}.`,
    careers: "View open positions",
    careersUnavailableCta: "See how to apply",
    careersReply: (n: number, titles: string) => `We have ${n} open position${n === 1 ? "" : "s"}: ${titles}. You can apply online from the Careers page.`,
    careersEmptyReply: (title: string, text: string) => `${title}. ${text}`,
    careersUnavailableReply: (title: string, text: string, email: string) => `${title}. ${text} (${email})`,
    leadership: "Meet our leadership",
    leadershipReply: (people: string) => `Our leadership team: ${people}.`,
    offices: "See offices and contact details",
    officesReply: (list: string) => `Our offices: ${list}.`,
    contact: "Open the contact form",
    contactReply: (email: string, phone: string) => `You can send an inquiry through our contact form, email ${email} or call ${phone}. Or use "Share your details" below and our team will reply.`,
    pricing: "Request a custom quote",
    pricingReply: "We don’t publish fixed prices: the cost of an Oracle Fusion HCM engagement depends on your scope, modules, countries and number of employees. Tell us about your project and we’ll prepare a custom quote.",
    about: "About Cloud Vantage",
    greeting: "Hello! I can guide you around the site: our Oracle HCM services, industries, case studies, careers, offices or how to contact us. What are you looking for?",
    thanks: "You’re welcome! Anything else I can help you find?",
    fallback: "I’m a site guide, so I can point you to the right page. Try asking about a service (for example payroll or core HR), careers, our offices or pricing, or pick a page below.",
  },
  ar: {
    explore: (name: string) => `استكشف ${name}`,
    allServices: "عرض جميع خدمات Oracle HCM",
    servicesReply: (names: string) => `نقدم استشارات Oracle Fusion HCM في: ${names}. اختر خدمة أدناه أو تصفح جميع الخدمات.`,
    highlights: "أبرز النقاط",
    industries: "عرض القطاعات",
    industriesReply: (names: string) => `نعمل مع مؤسسات في قطاعات: ${names}.`,
    caseStudies: "قراءة دراسات الحالة",
    caseStudiesReply: (titles: string) => `من دراسات الحالة لدينا: ${titles}.`,
    insights: "قراءة الرؤى",
    insightsReply: (titles: string) => `أحدث الرؤى: ${titles}.`,
    careers: "عرض الوظائف المتاحة",
    careersUnavailableCta: "اطّلع على طريقة التقديم",
    careersReply: (n: number, titles: string) => `${n === 1 ? "لدينا وظيفة متاحة" : `لدينا ${n} وظائف متاحة`}: ${titles}. يمكنك التقديم إلكترونيًا من صفحة الوظائف.`,
    careersEmptyReply: (title: string, text: string) => `${title}. ${text}`,
    careersUnavailableReply: (title: string, text: string, email: string) => `${title}. ${text} (${email})`,
    leadership: "تعرّف على فريق القيادة",
    leadershipReply: (people: string) => `فريق القيادة: ${people}.`,
    offices: "عرض المكاتب وبيانات التواصل",
    officesReply: (list: string) => `مكاتبنا: ${list}.`,
    contact: "فتح نموذج التواصل",
    contactReply: (email: string, phone: string) => `يمكنك إرسال استفسار عبر نموذج التواصل، أو مراسلتنا على ${email}، أو الاتصال على ${phone}. أو استخدم «شارك بياناتك» أدناه وسيتواصل معك فريقنا.`,
    pricing: "طلب عرض سعر مخصص",
    pricingReply: "لا ننشر أسعارًا ثابتة: تعتمد تكلفة مشاريع Oracle Fusion HCM على نطاق العمل والوحدات والدول وعدد الموظفين. أخبرنا عن مشروعك وسنعدّ لك عرض سعر مخصصًا.",
    about: "عن Cloud Vantage",
    greeting: "مرحبًا! يمكنني إرشادك داخل الموقع: خدمات Oracle HCM، والقطاعات، ودراسات الحالة، والوظائف، والمكاتب، وطرق التواصل. عمّ تبحث؟",
    thanks: "على الرحب والسعة! هل هناك شيء آخر أساعدك في الوصول إليه؟",
    fallback: "أنا مرشد للموقع، لذا أوجّهك إلى الصفحة المناسبة. جرّب السؤال عن خدمة (مثل الرواتب أو الموارد البشرية)، أو الوظائف، أو المكاتب، أو الأسعار، أو اختر صفحة أدناه.",
  },
} as const;

const LTR = (s: string) => `⁦${s}⁩`; // keep emails/phones readable inside Arabic text
const list = (items: readonly string[], locale: Locale) => items.join(locale === "ar" ? "، " : ", ");

// ---------------------------------------------------------------- intents

const COMMON = new Set(["oracle", "fusion", "hcm", "cloud", "with", "and", "for", "the", "your", "from", "into", "across", "what", "next", "how", "top", "watch", "in", "of", "to", "a", "an", "at", "on"]);
/** Distinctive words of a title (plus the whole title as a phrase) for keyword matching. */
const titleWords = (...titles: string[]) =>
  [...new Set(titles.filter(Boolean).flatMap((t) => [t, ...normalize(t).split(" ").filter((w) => w.length >= 4 && !COMMON.has(w))]))];

function intentsFor(site: SiteContent, locale: Locale, openingsState: OpeningsState): Intent[] {
  const t = T[locale];
  const en = siteFor("en");
  const services = site.collections.services.entries;
  const serviceCard = (slug: string): ActionCard => {
    const s = services.find((e) => e.slug === slug)!;
    return { title: t.explore(s.shortTitle ?? s.title), route: `/services/${slug}`, description: s.description };
  };
  const entryRoute = (base: string, e: { slug: string; sections: readonly unknown[] }) =>
    hasDetailPage(e as never) ? `/${base}/${e.slug}` : `/${base}#${e.slug}`;

  const intents: Intent[] = services.map((s) => {
    const enEntry = en.collections.services.entries.find((e) => e.slug === s.slug);
    return {
      id: `service:${s.slug}`,
      keywords: [...(SERVICE_WORDS[s.slug] ?? []), s.title, s.shortTitle ?? "", enEntry?.title ?? "", enEntry?.shortTitle ?? ""].filter(Boolean),
      build: () => {
        const caps = (s.capabilities ?? []).slice(0, 3);
        return {
          reply: `${s.shortTitle ?? s.title}: ${s.description}${caps.length ? `\n${t.highlights}: ${list(caps, locale)}.` : ""}`,
          cards: [serviceCard(s.slug)],
        };
      },
    };
  });

  // Every Industries tab (detailed entries + merged sectors), linked to its tab URL.
  const enTabs = industryTabs(en);
  for (const e of industryTabs(site)) {
    const enTab = enTabs.find((x) => x.slug === e.slug);
    intents.push({
      id: `industry:${e.slug}`,
      keywords: [e.title, enTab?.title ?? "", e.slug.replace(/-/g, " ")],
      build: () => ({ reply: `${e.title}: ${e.description}`, cards: [{ title: t.explore(e.title), route: `/industries/${e.slug}`, description: e.description }] }),
    });
  }

  // Individual case studies and insight articles, by their distinctive title words.
  for (const base of ["case-studies", "insights"] as const) {
    for (const e of site.collections[base].entries) {
      const enEntry = en.collections[base].entries.find((x) => x.slug === e.slug);
      intents.push({
        id: `${base}:${e.slug}`,
        keywords: titleWords(e.title, enEntry?.title ?? ""),
        build: () => ({ reply: `${e.title}: ${e.description}`, cards: [{ title: t.explore(e.title), route: entryRoute(base, e), description: e.description }] }),
      });
    }
  }

  // Only roles confirmed as live by the shared openings feed are offered for online application.
  const liveOpenings = openingsState.status === "live" ? openingsState.openings : [];
  liveOpenings.forEach((o) => {
    const enRole = en.careers.openings.find((x) => x.slug === o.slug);
    intents.push({
      id: `role:${o.slug}`,
      keywords: titleWords(o.title, enRole?.title ?? "", o.category, enRole?.category ?? ""),
      build: () => ({ reply: t.careersReply(1, `${o.title} (${o.location}, ${o.type})`), cards: [{ title: t.careers, route: "/careers#open-positions", description: o.title }] }),
    });
  });

  const allServicesCard: ActionCard = { title: t.allServices, route: "/services", description: site.collections.services.description };
  const contactCard: ActionCard = { title: t.contact, route: "/contact", description: site.contactPage.description };

  intents.push(
    {
      id: "services",
      keywords: WORDS.services,
      build: () => ({
        reply: t.servicesReply(list(services.map((s) => s.shortTitle ?? s.title), locale)),
        cards: [allServicesCard, serviceCard("payroll"), serviceCard("core-hr")].filter((c) => c.route),
      }),
    },
    {
      id: "industries",
      keywords: WORDS.industries,
      build: () => ({
        reply: t.industriesReply(list(industryTabs(site).map((e) => e.title), locale)),
        cards: [{ title: t.industries, route: "/industries", description: site.collections.industries.description }],
      }),
    },
    {
      id: "case-studies",
      keywords: WORDS.caseStudies,
      build: () => {
        const c = site.collections["case-studies"];
        return {
          reply: t.caseStudiesReply(list(c.entries.map((e) => e.title), locale)),
          cards: [{ title: t.caseStudies, route: "/case-studies", description: c.description }],
        };
      },
    },
    {
      id: "insights",
      keywords: WORDS.insights,
      build: () => {
        const c = site.collections.insights;
        return {
          reply: t.insightsReply(list(c.entries.map((e) => e.title), locale)),
          cards: [{ title: t.insights, route: "/insights", description: c.description }],
        };
      },
    },
    {
      id: "careers",
      keywords: WORDS.careers,
      build: () => {
        if (openingsState.status === "live") {
          return {
            reply: t.careersReply(liveOpenings.length, list(liveOpenings.map((o) => `${o.title} (${o.location})`), locale)),
            cards: [{ title: t.careers, route: "/careers#open-positions", description: site.careers.description }],
          };
        }
        const avail = site.careersPage.availability[openingsState.status];
        return {
          reply: openingsState.status === "empty"
            ? t.careersEmptyReply(avail.title, avail.text)
            : t.careersUnavailableReply(avail.title, avail.text, LTR(site.brand.email)),
          cards: [{
            title: openingsState.status === "unavailable" ? t.careersUnavailableCta : t.careers,
            route: "/careers#open-positions",
            description: avail.title,
          }],
        };
      },
    },
    {
      id: "leadership",
      keywords: [...WORDS.leadership, ...en.leaders.flatMap((l) => [l.name, l.name.split(" ")[0]])],
      build: () => ({
        reply: t.leadershipReply(list(site.leaders.map((l) => `${l.name}, ${l.role}`), locale)),
        cards: [{ title: t.leadership, route: "/about#leadership", description: site.home.leadership.subtitle }],
      }),
    },
    {
      id: "offices",
      keywords: WORDS.offices,
      build: () => ({
        reply: t.officesReply(list(site.offices.map((o) => `${o.city}: ${o.address}`), locale)),
        cards: [{ title: t.offices, route: "/contact#contact", description: site.contactPage.description }],
      }),
    },
    {
      id: "contact",
      keywords: WORDS.contact,
      build: () => ({ reply: t.contactReply(LTR(site.brand.email), LTR(site.brand.phone)), cards: [contactCard] }),
    },
    {
      id: "pricing",
      keywords: WORDS.pricing,
      build: () => ({ reply: t.pricingReply, cards: [{ ...contactCard, title: t.pricing }] }),
    },
    {
      id: "about",
      keywords: WORDS.about,
      build: () => ({ reply: site.brand.positioning, cards: [{ title: t.about, route: "/about", description: site.about.lead }] }),
    },
  );
  return intents;
}

// ---------------------------------------------------------------- entry point

/** Quickly checks whether a visitor query relates to hiring/careers so we only fetch live openings when needed. */
export function needsLiveOpenings(query: string, locale: Locale): boolean {
  const site = siteFor(locale);
  const en = siteFor("en");
  const careerKeywords = [
    ...WORDS.careers,
    ...site.careers.openings.flatMap((o, i) => titleWords(o.title, en.careers.openings[i]?.title ?? "", en.careers.openings[i]?.category ?? "")),
  ];
  return score(query, careerKeywords) >= 2;
}

export function navigate(query: string, locale: Locale, openingsState: OpeningsState = { status: "unavailable" }): NavigatorReply {
  const site = siteFor(locale);
  const t = T[locale];
  const fallbackCards: ActionCard[] = [
    { title: t.allServices, route: "/services", description: site.collections.services.description },
    { title: t.careers, route: "/careers", description: site.careers.description },
    { title: t.contact, route: "/contact", description: site.contactPage.description },
  ];

  const ranked = intentsFor(site, locale, openingsState)
    .map((intent) => ({ intent, score: score(query, intent.keywords) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  // Pure greetings / thanks (no topic in the same message).
  if (!ranked.length || ranked[0].score < 2) {
    if (score(query, WORDS.thanks) >= 2) return { reply: t.thanks, actionCards: [], intent: "thanks" };
    if (score(query, WORDS.greeting) >= 2) return { reply: t.greeting, actionCards: fallbackCards, intent: "greeting" };
  }
  if (!ranked.length) return { reply: t.fallback, actionCards: fallbackCards, intent: "fallback" };

  // A specific topic (one service or industry) beats a generic one ("payroll practice" → Payroll).
  const specific = ranked.find((r) => r.intent.id.includes(":") && r.score >= 2);
  if (specific && !ranked[0].intent.id.includes(":")) {
    ranked.splice(ranked.indexOf(specific), 1);
    ranked.unshift({ ...specific, score: Math.max(specific.score, ranked[0].score) });
  }
  const top = ranked[0];
  const built = top.intent.build();
  const cards = [...built.cards];
  // A clearly related second topic ("payroll cost", "chennai jobs") adds its card too.
  for (const other of ranked.slice(1, 3)) {
    if (other.score >= Math.max(2, top.score * 0.6)) {
      for (const card of other.intent.build().cards) {
        if (!cards.some((c) => c.route === card.route) && cards.length < 3) cards.push(card);
      }
    }
  }
  return { reply: built.reply, actionCards: cards, intent: top.intent.id };
}
