// Plain <img>: next/image adds inline style attributes, which the strict CSP blocks.
import Link from "@/components/localized-link";
import { getLocale, getSite } from "@/lib/i18n-server";
import { VisitorCounter } from "./visitor-counter";
import { BackToTop } from "./back-to-top";
import { MotionPauseToggle } from "./motion/motion-preferences";

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  LinkedIn: <path d="M6.5 9.5v8M6.5 6.5v.01M10.5 17.5v-4.5a2.5 2.5 0 0 1 5 0v4.5M10.5 9.5v8" />,
  X: <><path d="M4 4l11.733 16h4.267l-11.733 -16z" /><path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" /></>,
  Facebook: <path d="M14.5 8H13a1.5 1.5 0 0 0-1.5 1.5V19M9.5 12.5h5" />,
  Instagram: <><rect x="6" y="6" width="12" height="12" rx="3.5" /><circle cx="12" cy="12" r="2.8" /><path d="M15.6 8.4h.01" /></>,
  YouTube: <><rect x="4.5" y="7" width="15" height="10" rx="3" /><path d="m10.5 9.8 3.6 2.2-3.6 2.2Z" /></>,
};

export async function SiteFooter() {
  const { brand, contactCta, legalNav, primaryNav, ui } = await getSite();
  const f = ui.footer;
  const byHref = (href: string) => primaryNav.find((n) => n.href === href);
  const quick = ["/services", "/industries", "/case-studies", "/insights"].map(byHref).filter(Boolean) as { label: string; href: string }[];
  const company = [byHref("/about"), byHref("/careers"), contactCta].filter(Boolean) as { label: string; href: string }[];
  const resources = [{ label: f.articles, href: "/insights" }, { label: f.clientStories, href: "/case-studies" }];
  const col = (title: string, items: { label: string; href: string }[]) => (
    <div>
      <h2 className="text-sm font-semibold text-[#EAF2FF]">{title}</h2>
      <ul className="mt-3 space-y-0.5">
        {items.map((item) => (
          <li key={item.href + item.label}>
            <Link href={item.href} className="inline-flex min-h-9 items-center text-sm text-[rgb(234_242_255/0.72)] hover:text-white">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="sig-footer">
      <div className="site-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.1fr] lg:gap-8">
        <div className="lg:border-e lg:border-[rgb(86_170_255/0.16)] lg:pe-8">
          <Link href="/" className="inline-flex items-center gap-3.5 text-lg font-semibold leading-tight text-white">
            <img
              src="/images/brand/cvs-symbol.webp"
              alt=""
              aria-hidden="true"
              width={320}
              height={186}
              loading="lazy"
              decoding="async"
              className="h-auto w-12 shrink-0 select-none sm:w-16"
            />
            <span>{brand.name}</span>
          </Link>
          <p className="mt-4 max-w-[34ch] text-sm text-[rgb(234_242_255/0.72)]">{f.blurb}</p>
          <ul className="mt-4 space-y-0.5 text-sm">
            <li><a className="inline-flex min-h-9 items-center text-[rgb(234_242_255/0.82)] hover:text-white" href={`mailto:${brand.email}`}><span dir="ltr">{brand.email}</span></a></li>
            <li><a className="inline-flex min-h-9 items-center text-[rgb(234_242_255/0.82)] hover:text-white" href={brand.phoneHref}><span dir="ltr">{brand.phone}</span></a></li>
          </ul>
        </div>
        <nav aria-label={ui.nav.footerLabel} className="contents">
          {col(f.quickLinksTitle, quick)}
          {col(f.companyTitle, company)}
          {col(f.resourcesTitle, resources)}
        </nav>
        <div>
          <h2 className="text-sm font-semibold text-[#EAF2FF]">{f.connectTitle}</h2>
          <span className="sr-only">{f.socialLabel}</span>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {brand.socials.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} className="sig-social">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">{SOCIAL_ICONS[s.name]}</svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-[rgb(86_170_255/0.16)]">
        <div className="site-container flex flex-col gap-3 pt-5 pb-20 text-sm text-[rgb(234_242_255/0.7)] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <p>&copy; {brand.copyrightYear} {brand.name}. {f.rights}</p>
            <VisitorCounter locale={await getLocale()} label={f.visitorsLabel} template={f.visitors} />
          </div>
          <ul className="flex flex-wrap items-center gap-x-3 sm:gap-x-6">
            <li><BackToTop label={ui.backToTop} /></li>
            <li><MotionPauseToggle pauseLabel={f.pauseMotion} playLabel={f.playMotion} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 hover:text-white" /></li>
            {legalNav.map((item) => (
              <li key={item.href}><Link href={item.href} className="inline-flex min-h-11 items-center hover:text-white">{item.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
