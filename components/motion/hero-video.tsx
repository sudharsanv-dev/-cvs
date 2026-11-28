"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/localized-link";
import { useMotionPreferences } from "./motion-preferences";
import { Hero3DStage } from "@/components/home/hero3d/Hero3DStage";
import type { home } from "@/content/site";

interface HeroVideoProps {
  hero: typeof home.hero;
}

const SKYLINE_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iOCIgaGVpZ2h0PSI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjQiIGZpbGw9IiMwODEzMjEiLz48cmVjdCB5PSIyIiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTYyQTRDIiBmaWxsLW9wYWNpdHk9IjAuNiIvPjwvc3ZnPg==";

/**
 * Signature Blue 3D Hero section (matching approved homepage-reference.webp):
 * - 21:9 Doha dusk skyline background with priority loading and dark navy gradient overlay
 * - Left copy column: eyebrow with leading rule, 4-line gradient H1, lead copy, single CTA
 * - Right stage column: rotating 3D Cloud Vantage cloud on stationary pedestal
 */
export function HeroVideo({ hero }: HeroVideoProps) {
  const { reduced, paused } = useMotionPreferences();
  const heroRef = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced || paused || isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0 });
  };

  return (
    <section
      id="hero-section"
      ref={heroRef}
      aria-labelledby="hero-title"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="sig-hero relative -mt-20 flex flex-col justify-center pt-24 pb-20 lg:min-h-[min(100svh,52rem)] lg:pb-28"
    >
      {/* Doha Dusk Skyline Background Layer (never mirrored, dark navy gradient on text side) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <Image
          src="/images/hero/doha-skyline.webp"
          alt=""
          fill
          priority
          placeholder="blur"
          blurDataURL={SKYLINE_BLUR_DATA_URL}
          sizes="100vw"
          className="object-cover object-[8%_62%] brightness-110 saturate-[1.15]"
        />

        {/* Text-side deep navy gradient legibility scrim (respects LTR & RTL directionality) */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#081321]/80 via-[#081321]/30 to-transparent rtl:bg-gradient-to-l" />

        {/* Subtle blue radial bloom behind 3D cloud & pedestal */}
        <div className="absolute inset-y-0 end-[6%] w-[52%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,139,255,0.22)_0%,transparent_68%)]" />

        {/* Reflective gulf bay water shimmer along bottom horizon */}
        <div className="hero-water-shimmer absolute inset-x-0 bottom-12 h-24 bg-[linear-gradient(90deg,transparent_5%,rgba(56,168,255,0.1)_35%,rgba(246,184,94,0.12)_55%,rgba(56,168,255,0.08)_75%,transparent_95%)] blur-xl" />

        {/* Seamless fade to mandatory #081321 page background */}
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#081321] via-[#081321]/80 to-transparent" />
      </div>

      {/* Balanced 2-Column Hero Grid: Left Copy + Single CTA | Right 3D Cloud Stage */}
      <div className="site-container relative z-10 grid items-center gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-4">
        <div className="max-w-xl text-start">
          {/* Eyebrow with short leading rule */}
          <div className="hero-eyebrow-enter mb-4 flex items-center gap-3">
            <span aria-hidden="true" className="h-[1.5px] w-7 shrink-0 bg-[#56B8FF]" />
            <span className="text-xs font-semibold tracking-[0.14em] text-[#EAF2FF]/90 uppercase">
              {hero.eyebrow}
            </span>
          </div>

          {/* 4-Line H1 Headline (White + Luminous Blue Gradient) */}
          <h1 id="hero-title" className="sig-h1 max-w-[14ch]">
            <span>{hero.titleWhite} </span>
            <span className="sig-h1-accent">{hero.titleAccent}</span>
          </h1>

          {/* Concise Body Copy */}
          <p className="hero-lead-enter mt-5 max-w-[40ch] text-[1.0625rem] leading-relaxed text-[rgb(234_242_255/0.92)] [text-shadow:0_1px_12px_rgb(8_19_33/0.95)] sm:text-[1.125rem]">
            {hero.lead}
          </p>

          {/* Primary + secondary CTA */}
          <div className="hero-cta-enter mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={hero.primaryCta.href}
              className="sig-cta-pill inline-flex min-h-12 items-center gap-2.5 rounded-full px-7 py-3 text-[0.95rem] font-semibold"
            >
              <span>{hero.primaryCta.label}</span>
              <span aria-hidden="true" className="text-sm rtl:-scale-x-100">
                ↗
              </span>
            </Link>
            <Link
              href={hero.secondaryCta.href}
              className="sig-ghost-pill inline-flex min-h-12 items-center gap-2.5 rounded-full px-6 py-3 text-[0.95rem] font-medium"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5 text-[#9FD3FF]">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12Z" />
                <path d="M8.5 11h.01M12 11h.01M15.5 11h.01" />
              </svg>
              <span>{hero.secondaryCta.label}</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Rotating 3D Cloud on Stationary Pedestal */}
        <div className="cloud-stage mx-auto w-full">
          <Hero3DStage
            pointer={pointer}
            reduced={reduced || paused}
            isInView={isInView}
            isMobile={isMobile}
            ariaLabel={hero.stageLabel}
          />
        </div>
      </div>
    </section>
  );
}

export default HeroVideo;
