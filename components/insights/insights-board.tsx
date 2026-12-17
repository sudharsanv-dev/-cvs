"use client";

import { useMemo, useState } from "react";
import Link from "@/components/localized-link";
import { useCarousel } from "@/components/motion/use-carousel";

export type InsightPost = {
  slug: string;
  title: string;
  description: string;
  date?: string;
  dateLabel?: string;
  readTime?: string;
  href?: string;
  topic: string;
  topicLabel: string;
  image: string;
};

type Labels = {
  eyebrow: string; titleBefore: string; titleAccent: string; titleAfter: string; lead: string; topicsLabel: string;
  featuredLabel: string; featuredTopic: string; readCta: string; publishedLabel: string; readTimeLabel: string;
  latestTitle: string; latestLead: string; prevLabel: string; nextLabel: string; empty: string; results: string;
};

const Calendar = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="16" rx="2.5" /><path d="M8 2.5v4M16 2.5v4M3.5 9.5h17" /></svg>
);
const Clock = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
const Chevron = ({ back }: { back?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100"><path d={back ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} /></svg>
);

function Meta({ post, labels }: { post: InsightPost; labels: Labels }) {
  return (
    <p className="ins-meta">
      {post.dateLabel && (
        <span><Calendar /><span className="sr-only">{labels.publishedLabel}: </span><time dateTime={post.date}>{post.dateLabel}</time></span>
      )}
      {post.readTime && (
        <span><Clock /><span className="sr-only">{labels.readTimeLabel}: </span>{post.readTime}</span>
      )}
    </p>
  );
}

/** Hero copy + topic filter, featured insight and the "Latest" carousel (one client island: they share the topic state). */
export function InsightsBoard({ posts, featured, topics, labels }: {
  posts: InsightPost[];
  featured?: InsightPost;
  topics: readonly { id: string; label: string }[];
  labels: Labels;
}) {
  const [topic, setTopic] = useState("all");
  // A topic filters the feature too: the featured story shows only when it matches, and the list
  // never repeats it, so every matching article appears exactly once.
  const featureVisible = !!featured && (topic === "all" || featured.topic === topic);
  const shown = useMemo(
    () => posts.filter((p) => (topic === "all" || p.topic === topic) && !(featureVisible && p.slug === featured?.slug)),
    [posts, featured, topic, featureVisible],
  );
  // The track remounts per topic (replays the entrance), so the hook re-binds per topic.
  const { track, active, positions, goTo } = useCarousel<HTMLUListElement>(shown.length, topic);
  // aria-disabled, not disabled: a natively disabled button drops keyboard focus to <body> at the ends.
  const atStart = active <= 0;
  const atEnd = active >= positions - 1;

  return (
    <>
      <section className="ins-hero" data-tilt="hero" aria-labelledby="ins-title">
        <div className="ins-hero-art" aria-hidden="true">
          <div className="ins-prism-stage">
            <picture className="block size-full">
              <source type="image/avif" srcSet="/images/insights/header-prism.avif" />
              <img src="/images/insights/header-prism.webp" width="960" height="540" alt="" fetchPriority="high" decoding="async" />
            </picture>
            <span className="ins-feature-glow" />
          </div>
        </div>
        <div className="ins-hero-copy">
          <p className="ins-eyebrow">{labels.eyebrow}</p>
          <h1 id="ins-title">
            {labels.titleBefore} <span className="sig-h1-accent">{labels.titleAccent}</span> {labels.titleAfter}
          </h1>
          <p className="ins-lead">{labels.lead}</p>
          <div className="ins-topics" role="group" aria-label={labels.topicsLabel}>
            {topics.map((t) => (
              <button key={t.id} type="button" className="ins-topic-btn" aria-pressed={topic === t.id} aria-controls="ins-latest-list" onClick={() => setTopic(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {featured && featureVisible && (
        <article id={featured.slug} className="ins-feature" aria-labelledby="ins-feature-title">
          <div className="ins-feature-art" data-tilt="scene" aria-hidden="true">
            <div className="ins-feature-stage">
              <picture className="block size-full">
                <source type="image/avif" srcSet="/images/insights/featured-panels.avif" />
                <img src="/images/insights/featured-panels.webp" width="960" height="540" alt="" decoding="async" />
              </picture>
              <span className="ins-feature-glow" />
            </div>
          </div>
          <div className="ins-feature-copy">
            <p className="ins-kicker">{labels.featuredLabel} <span aria-hidden="true">·</span> {labels.featuredTopic}</p>
            <h2 id="ins-feature-title">{featured.title}</h2>
            <p className="ins-feature-text">{featured.description}</p>
            <Meta post={featured} labels={labels} />
            {featured.href && (
              <Link href={featured.href} className="ins-cta">
                {labels.readCta}<span className="sr-only">: {featured.title}</span>
                <span aria-hidden="true" className="ins-cta-arrow">→</span>
              </Link>
            )}
          </div>
        </article>
      )}

      <section className="ins-latest" aria-labelledby="ins-latest-title">
        <div className="ins-latest-head">
          <div>
            <h2 id="ins-latest-title">{labels.latestTitle}</h2>
            <p>{labels.latestLead}</p>
          </div>
          {positions > 1 && (
            <div className="ins-arrows">
              <button type="button" className="ins-arrow" aria-label={labels.prevLabel} aria-controls="ins-latest-list" aria-disabled={atStart} onClick={() => !atStart && goTo(active - 1)}>
                <Chevron back />
              </button>
              <button type="button" className="ins-arrow" aria-label={labels.nextLabel} aria-controls="ins-latest-list" aria-disabled={atEnd} onClick={() => !atEnd && goTo(active + 1)}>
                <Chevron />
              </button>
            </div>
          )}
        </div>
        {/* Always mounted, so screen readers announce every topic change. */}
        <p className="sr-only" role="status">{shown.length ? labels.results.replace("{n}", String(shown.length)) : labels.empty}</p>
        {shown.length === 0 ? (
          <p id="ins-latest-list" className="ins-empty">{labels.empty}</p>
        ) : (
          <ul id="ins-latest-list" ref={track} className="ins-track" key={topic}>
            {shown.map((p, i) => {
              const isArchitecture = p.slug === "designing-a-scalable-fusion-hcm-architecture";
              const thumb = p.slug === "top-oracle-fusion-hcm-trends-2027" ? "trends-blocks" : p.image;
              return (
                <li key={p.slug} id={p.slug === featured?.slug ? undefined : p.slug} className="ins-card" data-tilt="card">
                  <div className="ins-thumb" aria-hidden="true">
                    {isArchitecture ? (
                      <picture className="block size-full">
                        <img
                          src="/images/insights/architecture-modules.webp"
                          width="1024"
                          height="682"
                          sizes="(max-width: 760px) 34vw, 14vw"
                          alt=""
                          loading={i < 3 ? "eager" : "lazy"}
                          decoding="async"
                          data-thumb="architecture-modules"
                        />
                      </picture>
                    ) : (
                      <picture className="block size-full">
                        <source type="image/avif" srcSet={`/images/insights/${thumb}.avif`} />
                        <img src={`/images/insights/${thumb}.webp`} width="640" height="400" alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" />
                      </picture>
                    )}
                  </div>
                  <div className="ins-card-body">
                    <p className="ins-kicker">{p.topicLabel}</p>
                    <h3>{p.href ? <Link href={p.href} className="ins-card-link">{p.title}</Link> : p.title}</h3>
                    <Meta post={p} labels={labels} />
                  </div>
                  <span className="ins-card-shine sig-card-shine" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
