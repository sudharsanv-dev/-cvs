import Image from "next/image";
import Link from "next/link";
import { HeaderMotion } from "@/components/motion/header-motion";
import { getLocale, getSite } from "@/lib/i18n-server";
import { LanguageToggle } from "./language-toggle";
import { LiveClock } from "./live-clock";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { EmployeeCorner } from "./employee-corner";
import { employeePortalUrl } from "@/content/site";

/** Floating glass pill header (v3). Sticky, so it stays reachable on every page. */
export async function SiteHeader() {
  const { brand, contactCta, primaryNav, ui } = await getSite();
  const locale = await getLocale();
  const employee = {
    ...(locale === "ar"
      ? { title: "ركن الموظفين", internal: "الدخول الداخلي", admin: "دخول الإدارة" }
      : { title: "Employee Corner", internal: "Internal Login", admin: "Admin Login" }),
    portal: employeePortalUrl(),
  };
  return (
    <header className="vt-anchor sticky top-0 z-50 pt-3">
      <div className="site-container">
        <HeaderMotion>
          <Link href="/" className="flex shrink-0 items-center gap-3 rounded-full" aria-label={ui.homeLinkLabel}>
            <Image
              src={brand.logo.src}
              width={brand.logo.width}
              height={brand.logo.height}
              alt=""
              loading="eager"
              className="h-10 w-auto rounded-[10px]"
            />
            <span className="hidden text-[0.95rem] font-semibold tracking-tight text-ink sm:inline">{brand.name}</span>
          </Link>

          <nav aria-label={ui.nav.primaryLabel} className="hidden xl:block">
            <NavLinks items={primaryNav} />
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden xl:block"><EmployeeCorner links={employee} /></div>
            <Link
              href={contactCta.href}
              className="hidden min-h-11 items-center rounded-full bg-action px-5 font-semibold text-white shadow-action transition-colors hover:bg-action-hover xl:inline-flex"
            >
              {contactCta.label}
            </Link>
            <LanguageToggle locale={locale} text={ui.language.switchText} label={ui.language.switchLabel} />
            <LiveClock locale={locale} t={ui.clock} />
            <MobileMenu items={primaryNav} cta={contactCta} labels={ui.nav} employee={employee} />
          </div>
        </HeaderMotion>
      </div>
    </header>
  );
}
