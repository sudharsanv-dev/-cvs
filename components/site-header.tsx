import Image from "next/image";
import Link from "@/components/localized-link";
import { HeaderMotion } from "@/components/motion/header-motion";
import { getLocale, getSite } from "@/lib/i18n-server";
import { caseStudiesNav, employeePortalUrl, hasDetailPage } from "@/content/site";
import { LanguageToggle } from "./language-toggle";
import { LiveClock } from "./live-clock";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, type NavDropdowns } from "./nav-links";
import { EmployeeCorner } from "./employee-corner";
import { SearchDialog, type SearchEntryItem } from "./search-dialog";

/** Signature Blue 3D full-width transparent -> dark glass sticky header. */
export async function SiteHeader() {
  const { brand, contactCta, primaryNav, home, collections, ui } = await getSite();
  const locale = await getLocale();

  const employee = {
    ...(locale === "ar"
      ? { title: "ركن الموظفين", internal: "الدخول الداخلي", admin: "دخول الإدارة" }
      : { title: "Employee Corner", internal: "Internal Login", admin: "Admin Login" }),
    portal: employeePortalUrl(),
  };

  const dropdowns: NavDropdowns = {
    expertise: home.expertise.areas.map((area) => ({
      label: area.title,
      href: `/services/${area.id}`,
      description: area.text,
    })),
    industries: collections.industries.entries.map((ind) => ({
      label: ind.title,
      href: hasDetailPage(ind) ? `/industries/${ind.slug}` : `/industries#${ind.slug}`,
      description: ind.description,
    })),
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
      title: caseStudiesNav.label,
      description: collections["case-studies"].description,
      href: caseStudiesNav.href,
      category: "pages" as const,
    },
    {
      title: contactCta.label,
      description: home.contact.text,
      href: contactCta.href,
      category: "pages" as const,
    },
    ...collections.services.entries.map((s) => ({
      title: s.title,
      description: s.description,
      href: `/services/${s.slug}`,
      category: "services" as const,
    })),
    ...collections.industries.entries.map((ind) => ({
      title: ind.title,
      description: ind.description,
      href: hasDetailPage(ind) ? `/industries/${ind.slug}` : `/industries#${ind.slug}`,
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
          <Image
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
          <NavLinks
            items={primaryNav}
            dropdowns={dropdowns}
            allLabelTemplate={ui.nav.allLabel}
            openSubmenuTemplate={ui.nav.openSubmenu}
            closeSubmenuTemplate={ui.nav.closeSubmenu}
          />
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
          <MobileMenu items={primaryNav} cta={contactCta} labels={ui.nav} employee={employee} dropdowns={dropdowns} />
        </div>
      </HeaderMotion>
    </header>
  );
}
