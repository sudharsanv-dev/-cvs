import Link from "@/components/localized-link";
import { ViewTransition } from "react";
import { entryMorphName } from "./morph-name";
import { hasDetailPage, type Collection } from "@/content/site";
import { getSite } from "@/lib/i18n-server";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";

interface CollectionIndexProps {
  basePath: string;
  collection: Collection;
}

/**
 * Collection index (v3): a grid of glass cards. Cards with a detail page use one
 * link (the title) stretched over the card; index-only entries render without a link.
 * Enhanced with batch reveal and hover tilt/spotlight.
 */
export async function CollectionIndex({ basePath, collection }: CollectionIndexProps) {
  const { collectionLabels } = await getSite();
  return (
    <>
      <section aria-label={collection.title} className="site-container pb-[clamp(4rem,7vw,7rem)] pt-6 md:pt-8">
        <Reveal>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {collection.entries.map((entry) => {
              const linked = hasDetailPage(entry);
              return (
                <li key={entry.slug} id={entry.slug} data-reveal-item className="h-full">
                  <TiltCard className="h-full">
                    <div
                      className={`glass squircle relative flex h-full flex-col rounded-card p-7 ${
                        linked ? "transition-colors hover:bg-white/[0.04]" : ""
                      }`}
                    >
                      {entry.label && <p className="text-sm font-semibold text-link">{entry.label}</p>}
                      {entry.date && (
                        <time dateTime={entry.date} className="text-sm text-ink-3">
                          {entry.dateLabel ?? entry.date}
                        </time>
                      )}
                      <h2 className="mt-3 text-xl font-semibold tracking-tight first:mt-0 md:text-2xl text-ink">
                        {linked ? (
                          <Link
                            href={`/${basePath}/${entry.slug}`}
                            className="after:absolute after:inset-0 after:rounded-card hover:text-link focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
                          >
                            <ViewTransition name={entryMorphName(basePath, entry.slug)} share="morph" default="none">
                              <span className="inline-block">{entry.title}</span>
                            </ViewTransition>
                          </Link>
                        ) : (
                          entry.title
                        )}
                      </h2>
                      <p className="mt-3 text-base text-ink-2">{entry.description}</p>
                      {entry.highlight && (
                        <p className="mt-5 inline-flex items-center gap-2 self-start rounded-full border border-hairline bg-chrome/60 px-3 py-1 text-xs font-semibold text-ink">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-line" />
                          {entry.highlight}
                        </p>
                      )}
                      {linked && (
                        <span aria-hidden="true" className="mt-auto pt-6 text-sm font-semibold text-link">
                          {collectionLabels.exploreAction} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
                        </span>
                      )}
                    </div>
                  </TiltCard>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </section>
    </>
  );
}

export default CollectionIndex;
