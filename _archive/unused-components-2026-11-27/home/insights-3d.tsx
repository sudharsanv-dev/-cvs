"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMotionPreferences } from "@/components/motion/motion-preferences";

export interface InsightCardItem {
  slug: string;
  date: string;
  dateLabel: string;
  title: string;
  text: string;
  href?: string;
}

interface Insights3DProps {
  title: string;
  intro: string;
  cta: string;
  posts: readonly InsightCardItem[];
  headingAs?: "h1" | "h2";
}

const CARD_MEDIA: readonly { image: string; icon: ReactNode }[] = [
  {
    image: "/images/insight-roi.jpg",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M4 20h16M7 17v-4M12 17V9M17 17V6" />
        <path d="m6 11 5-4 3 2 4-4" />
      </svg>
    ),
  },
  {
    image: "/images/insight-migration.jpg",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.4 4.5 4.5 0 0 0 6.5 18Z" />
      </svg>
    ),
  },
  {
    image: "/images/insight-redwood.jpg",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
      </svg>
    ),
  },
];

const RESTING_ROTATION = ["lg:rotate-y-[7deg]", "lg:rotate-y-0 lg:scale-[1.02]", "lg:-rotate-y-[7deg]"];

export function Insights3D({ title, intro, cta, posts, headingAs = "h2" }: Insights3DProps) {
  const HeadingTag = headingAs;
  const { reduced } = useMotionPreferences();
  const [activeIndex, setActiveIndex] = useState(1);
  const [tilt, setTilt] = useState<{ index: number; rx: number; ry: number; mx: number; my: number } | null>(null);

  const handleMouseMove = (index: number, e: React.MouseEvent<HTMLLIElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      index,
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      mx: px * 100,
      my: py * 100,
    });
  };

  return (
    <section
      id="insights"
      aria-labelledby="insights-title"
      className="relative overflow-hidden bg-linear-to-b from-[#080e1d] via-[#050c1b] to-[#080e1d] py-16 md:py-24"
    >
      {/* Subtle sweeping cyan light arc behind cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        fill="none"
        className="pointer-events-none absolute inset-x-0 top-12 h-[380px] w-full opacity-45"
        preserveAspectRatio="none"
      >
        <path
          d="M-60 360 C 320 280, 920 190, 1500 35"
          stroke="rgba(56,189,248,0.35)"
          strokeWidth="1.5"
        />
        <path
          d="M-60 390 C 360 315, 960 220, 1500 75"
          stroke="rgba(37,99,235,0.22)"
          strokeWidth="1"
        />
      </svg>

      <div className="site-container relative z-10">
        {/* Centered Header */}
        <div className="mx-auto max-w-3xl text-center">
          <HeadingTag
            id="insights-title"
            className="text-3xl font-bold tracking-tight text-white/95 sm:text-4xl lg:text-[2.75rem] lg:leading-tight"
          >
            {title}
          </HeadingTag>
          <p className="mx-auto mt-3 max-w-[56ch] text-base text-white/65 md:text-lg">
            {intro}
          </p>
        </div>

        {/* 3D Perspective Cards Grid */}
        <ul className="mt-10 grid gap-6 [perspective:1200px] lg:grid-cols-3 lg:gap-5">
          {posts.map((post, i) => {
            const media = CARD_MEDIA[i % CARD_MEDIA.length];
            const isActive = activeIndex === i;
            const isTilted = tilt?.index === i;

            const dynamicStyle =
              !reduced && isTilted
                ? {
                    transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-6px) scale(1.02)`,
                  }
                : undefined;

            return (
              <li
                key={post.slug}
                id={post.slug}
                onMouseEnter={() => setActiveIndex(i)}
                onMouseMove={(e) => handleMouseMove(i, e)}
                onMouseLeave={() => setTilt(null)}
                style={dynamicStyle}
                className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-linear-to-b from-[#0b1b3a]/85 to-[#060f23]/95 backdrop-blur-xl transition-all duration-300 ease-out [transform-style:preserve-3d] ${
                  !reduced && !isTilted ? (RESTING_ROTATION[i] ?? "") : ""
                } ${
                  isActive
                    ? "border-sky-400/50 shadow-[0_20px_50px_-18px_rgba(56,189,248,0.42)]"
                    : "border-white/12 shadow-[0_20px_45px_-20px_rgba(0,0,0,0.85)] hover:border-sky-300/35"
                }`}
              >
                {/* Pointer spotlight */}
                {!reduced && isTilted && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 opacity-75 transition-opacity"
                    style={{
                      background: `radial-gradient(320px circle at ${tilt.mx}% ${tilt.my}%, rgba(56, 189, 248, 0.14), transparent 70%)`,
                    }}
                  />
                )}

                {/* Top Photorealistic Visual */}
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <Image
                    src={media.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 380px, 100vw"
                    className="object-cover brightness-[0.88] transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#08152e] via-transparent to-transparent" />
                </div>

                {/* Card Body */}
                <div className="relative z-10 flex flex-1 flex-col p-6 pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <time dateTime={post.date} className="text-xs font-medium text-white/55">
                      {post.dateLabel}
                    </time>
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
                      {media.icon}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold leading-snug tracking-tight text-white/95 sm:text-xl">
                    {post.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {post.text}
                  </p>

                  {post.href && <Link
                    href={post.href}
                    className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-5 text-sm font-semibold text-sky-300 transition-colors hover:text-white"
                  >
                    <span>{cta}</span>
                    <span className="sr-only">: {post.title}</span>
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                      ›
                    </span>
                  </Link>}
                </div>

                {/* Subtle bottom glowing cyan rim */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-sky-400/70 to-transparent transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-80"
                  }`}
                />
              </li>
            );
          })}
        </ul>

      </div>
    </section>
  );
}
