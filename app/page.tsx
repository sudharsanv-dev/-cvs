import Link from "next/link";
import { hasDetailPage } from "@/content/site";
import { getLocale, getSite } from "@/lib/i18n-server";
import { Discovery } from "@/components/contact/discovery";
import { HeroVideo } from "@/components/motion/hero-video";
import { RecordJourney } from "@/components/home/record-journey";

export default async function HomePage() {
  const { home, motion, collections } = await getSite();
  const locale = await getLocale();
  return (
    <>
      <HeroVideo hero={home.hero} stats={home.stats} videoCopy={motion.heroVideo} locale={locale} />
      <RecordJourney />
      <div className="site-container py-12">
        <section id="insights" aria-labelledby="home-insights">
          <h2 id="home-insights" className="type-section text-ink">{collections.insights.title}</h2>
          <ul className="mt-5 divide-y divide-hairline border-y border-hairline">
            {collections.insights.entries.slice(0, 3).map((entry) => (
              <li key={entry.slug}>
                <Link className="flex items-center justify-between gap-4 py-4 font-medium text-ink-2 hover:text-link"
                  href={hasDetailPage(entry) ? `/insights/${entry.slug}` : `/insights#${entry.slug}`}>
                  {entry.title}<span aria-hidden="true" className="text-link rtl:rotate-180">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Discovery home from="/" />
    </>
  );
}
