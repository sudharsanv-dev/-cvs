import Link from "next/link";
import { getSite } from "@/lib/i18n-server";
import { BackToTop } from "./back-to-top";

export async function SiteFooter() {
  const { brand, contactCta, legalNav, offices, primaryNav, ui } = await getSite();
  return (
    <footer className="squircle mx-2 mb-2 rounded-feature border border-hairline bg-chrome/60 md:mx-3 md:mb-3">
      <div className="site-container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-lg font-semibold text-ink">{brand.name}</p>
          <p className="mt-2 text-sm">{brand.partnerLabel}</p>
          <ul className="mt-5 space-y-1">
            <li>
              <a className="link-inline inline-flex min-h-11 items-center" href={`mailto:${brand.email}`}>
                <span dir="ltr">{brand.email}</span>
              </a>
            </li>
            <li>
              <a className="link-inline inline-flex min-h-11 items-center" href={brand.phoneHref}>
                <span dir="ltr">{brand.phone}</span>
              </a>
            </li>
          </ul>
          <div className="mt-5">
            <span className="sr-only">{ui.footer.socialLabel}</span>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {brand.socials.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-inline inline-flex min-h-11 items-center text-ink-2 hover:text-ink"
                  >
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h2 className="text-sm font-semibold tracking-normal text-ink-3">{ui.footer.officesTitle}</h2>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {offices.map((office) => (
              <li key={office.city}>
                <address className="not-italic">
                  <span className="block font-semibold text-ink">{office.city}</span>
                  <span className="block text-sm">{office.label}</span>
                  <span className="mt-1 block text-sm">{office.address}</span>
                </address>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={ui.nav.footerLabel} className="lg:col-span-3">
          <h2 className="text-sm font-semibold tracking-normal text-ink-3">{ui.footer.exploreTitle}</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {[...primaryNav, contactCta].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center text-sm hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-hairline">
        <div className="site-container flex flex-col gap-3 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {brand.copyrightYear} {brand.name}. {ui.footer.rights}
          </p>
          <ul className="flex flex-wrap gap-x-6">
            <li>
              <BackToTop label={ui.backToTop} />
            </li>
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
