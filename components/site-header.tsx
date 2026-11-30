// Plain <img>: next/image adds inline style attributes, which the strict CSP blocks.
import Link from "@/components/localized-link";
import { HeaderMotion } from "@/components/motion/header-motion";
import { getLocale, getSite } from "@/lib/i18n-server";
import { employeePortalUrl, hasDetailPage } from "@/content/site";
import { industryTabs } from "@/lib/industries";
import { LanguageToggle } from "./language-toggle";
import { LiveClock } from "./live-clock";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { EmployeeCorner } from "./employee-corner";
import { SearchDialog, type SearchEntryItem } from "./search-dialog";

/** Signature Blue 3D full-width transparent -> dark glass sticky header. */
export async function SiteHeader() {
  const site = await getSite();
  const { brand, contactCta, primaryNav, home, collections, ui } = site;
  const locale = await getLocale();

  const employee = {
    ...(locale === "ar"
      ? { title: "ركن الموظفين", internal: "الدخول الداخلي", admin: "دخول الإدارة" }
      : { title: "Employee Corner", internal: "Internal Login", admin: "Admin Login" }),
    portal: employeePortalUrl(),
  };


  const searchItems: SearchEntryItem[] = [
    ...primaryNav.map((item) => ({
      title: item.label,
      description: item.href === "/services"
        ? collections.services.description
        : item.href === "/industries"
          ? collections.industries.description
          : item.href === "/insights"
            ? collections.insights.description
            : item.label,
      href: item.href,
      category: "pages" as const,
    })),
    {
      title: contactCta.label,
      description: home.contact.text,
      href: contactCta.href,
      category: "pages" as const,
    },
    // Public staff sign-in landing page (reachable via Employee Corner); nothing behind it is indexed.
    {
      title: employee.admin,
      description: employee.title,
      href: "/admin/login",
      category: "pages" as const,
    },
    ...collections.services.entries.map((s) => ({
      title: s.title,
      description: s.description,
      href: `/services/${s.slug}`,
      category: "services" as const,
    })),
    ...industryTabs(site).map((ind) => ({
      title: ind.title,
      description: ind.description,
      href: `/industries/${ind.slug}`,
      category: "industries" as const,
    })),
    ...collections.insights.entries.map((ins) => ({
      title: ins.title,
      description: ins.description,
      href: hasDetailPage(ins) ? `/insights/${ins.slug}` : `/insights#${ins.slug}`,
      category: "insights" as const,
    })),
  ];

  const brandWords = brand.name.split(" ");
  const topBrand = brandWords.length >= 2 ? `${brandWords[0]} ${brandWords[1]}` : brand.name;
  const subBrand = brandWords.length >= 3 ? brandWords.slice(2).join(" ") : "";

  return (
    <header className="vt-anchor sticky top-0 z-50">
      <HeaderMotion>
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full">
          <span className="sr-only sm:hidden">{brand.name}</span>
          <img
            src={brand.logo.src}
            width={brand.logo.width}
            height={brand.logo.height}
            alt=""
            loading="eager"
            className="h-9 w-auto rounded-[10px]"
          />
          <span className="hidden leading-tight sm:flex sm:flex-col">
            <span className="text-[0.95rem] font-semibold tracking-tight text-white">{topBrand}</span>
            {subBrand && <span className="text-[0.8rem] font-medium tracking-tight text-[rgb(234_242_255/0.82)]">{subBrand}</span>}
          </span>
        </Link>

        <nav aria-label={ui.nav.primaryLabel} className="hidden xl:block">
          <NavLinks items={primaryNav} />
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 max-[340px]:gap-1 sm:gap-2 xl:max-[1439px]:gap-1">
          <SearchDialog items={searchItems} strings={ui.search} />
          <LanguageToggle locale={locale} text={ui.language.switchText} label={ui.language.switchLabel} />
          <LiveClock locale={locale} t={ui.clock} />
          <div className="hidden xl:block">
            <EmployeeCorner links={employee} />
          </div>
          <Link
            href={contactCta.href}
            className="sig-cta-pill hidden min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold xl:inline-flex"
          >
            <span>{contactCta.label}</span>
            <span aria-hidden="true" className="text-xs rtl:-scale-x-100">↗</span>
          </Link>
          <MobileMenu items={primaryNav} cta={contactCta} labels={ui.nav} employee={employee} />
        </div>
      </HeaderMotion>
    </header>
  );
}
