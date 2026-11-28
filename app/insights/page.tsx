import type { Metadata } from "next";
import Link from "@/components/localized-link";
import { metaDescription } from "@/lib/seo";
import { hasDetailPage, type Entry } from "@/content/site";
import { getSite, localeAlternates } from "@/lib/i18n-server";
import { contactHref } from "@/lib/contact-link";
import { TiltScope } from "@/components/home/tilt-scope";
import { InsightsBoard, type InsightPost } from "@/components/insights/insights-board";
import "./insights.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const collection = site.collections.insights;
  return { title: collection.title, description: metaDescription(collection.description, site.brand.positioning), alternates: await localeAlternates("/insights") };
}

/** Whole minutes at ~200 words a minute, from the article text itself (Arabic words split on spaces too). */
function readMinutes(entry: Entry) {
  const words = entry.sections.reduce((n, s) => n + s.text.trim().split(/\s+/).length + (s.title?.split(/\s+/).length ?? 0), 0);
  return words ? Math.max(1, Math.round(words / 200)) : 0;
}

export default async function InsightsPage() {
  const { collections, insightsPage: page } = await getSite();
  const entries = collections.insights.entries;
  const posts: InsightPost[] = page.posts.flatMap((meta) => {
    const entry = entries.find((e) => e.slug === meta.slug);
    if (!entry) return [];
    const minutes = readMinutes(entry);
    return [{
      ...meta,
      title: entry.title,
      description: entry.description,
      date: entry.date,
      dateLabel: entry.dateLabel,
      readTime: minutes ? page.readTime.replace("{n}", String(minutes)) : undefined,
      href: hasDetailPage(entry) ? `/insights/${entry.slug}` : undefined,
      topicLabel: page.topics.find((t) => t.id === meta.topic)?.label ?? meta.topic,
    }];
  });
  const featured = posts.find((p) => p.slug === page.featuredSlug);

  return (
    <TiltScope className="sig-page ins-page">
      <svg className="ins-waves" aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none">
        <path d="M-50 560C300 470 600 650 940 540S1400 380 1680 450" />
        <path d="M-50 620C320 540 620 720 960 610S1420 460 1680 540" />
      </svg>
      <InsightsBoard posts={posts} featured={featured} topics={page.topics}
        labels={{ eyebrow: page.eyebrow, titleBefore: page.titleBefore, titleAccent: page.titleAccent, titleAfter: page.titleAfter,
          lead: page.lead, topicsLabel: page.topicsLabel, featuredLabel: page.featuredLabel, featuredTopic: page.featuredTopic,
          readCta: page.readCta, publishedLabel: page.publishedLabel, readTimeLabel: page.readTimeLabel, latestTitle: page.latestTitle,
          latestLead: page.latestLead, prevLabel: page.prevLabel, nextLabel: page.nextLabel, empty: page.empty, results: page.results }} />
      <section className="ins-subscribe" aria-labelledby="ins-subscribe-title">
        <span className="ins-mail" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></svg>
        </span>
        <div className="ins-subscribe-copy">
          <h2 id="ins-subscribe-title">{page.subscribe.title}</h2>
          <p>{page.subscribe.text}</p>
        </div>
        <div className="ins-subscribe-actions">
          <Link href="/case-studies" className="ins-ghost">
            {page.subscribe.explore}<span aria-hidden="true" className="ins-cta-arrow">→</span>
          </Link>
          <Link href={contactHref({ from: "/insights" })} className="ins-cta">
            {page.subscribe.cta}
            <svg aria-hidden="true" className="ins-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>
          </Link>
        </div>
      </section>
    </TiltScope>
  );
}
