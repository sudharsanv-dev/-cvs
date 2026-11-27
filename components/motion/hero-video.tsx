"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMotionValue } from "framer-motion";
import { gsap } from "./gsap";
import { useMotionPreferences } from "./motion-preferences";
import { CountUp } from "./count-up";
import { Magnetic } from "./magnetic";
import { HeroOfficeEnvironment } from "@/components/home/hero3d/HeroOfficeEnvironment";
import { Hero3DStage } from "@/components/home/hero3d/Hero3DStage";
import type { home, motion } from "@/content/site";
import type { Locale } from "@/lib/i18n";

interface HeroVideoProps {
  hero: typeof home.hero;
  stats: typeof home.stats;
  /** Optional legacy visual fallback if explicitly overridden. */
  visual?: ReactNode;
  /** Background video settings and its control labels (localised). */
  videoCopy: typeof motion.heroVideo;
  /** Current locale for bilingual EN/AR directionality and module labels. */
  locale?: Locale;
}

export function HeroVideo({
  hero,
  stats,
  visual,
  videoCopy,
  locale = "en",
}: HeroVideoProps) {
  const { reduced, paused, togglePause } = useMotionPreferences();
  const heroRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const cubeElevationMV = useMotionValue(0);

  const isRtl = locale === "ar";
  const videoEnabled = videoCopy.enabled;

  // Detect mobile breakpoint (< 768px) for particle & chip layout optimization
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Pause Three.js frameloop whenever Hero scrolls out of viewport (strict 60fps budget)
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Video play/pause management (when optional background video is enabled)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoEnabled) return;

    if (reduced || paused) {
      video.pause();
      return;
    }

    const nav = navigator as unknown as { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) {
      video.pause();
      return;
    }

    const handleVisibility = () => {
      if (document.hidden) video.pause();
      else video.play().catch(() => {});
    };

    document.addEventListener("visibilitychange", handleVisibility);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !document.hidden && !reduced && !paused) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.15 }
    );

    if (heroRef.current) observer.observe(heroRef.current);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      observer.disconnect();
    };
  }, [reduced, paused, videoEnabled]);

  // Subtle scroll exit scrub
  useEffect(() => {
    if (reduced) return;
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroEl,
          start: "top top",
          end: "bottom top",
          scrub: 0.8,
        },
      });

      if (mediaRef.current) {
        tl.to(mediaRef.current, { opacity: 0, scale: 1.08, ease: "none" }, 0);
      }
      if (visualRef.current) {
        tl.to(visualRef.current, { y: -32, opacity: 0.35, ease: "none" }, 0);
      }
    }, heroRef);

    return () => ctx.revert();
  }, [reduced]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduced || isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0 });
    setHoveredId(null);
  };

  const titleWords = hero.title.split(" ");

  return (
    <section
      id="hero-section"
      ref={heroRef}
      aria-labelledby="hero-title"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative -mt-[76px] overflow-x-clip"
    >
      <div className="cloud-hero relative flex flex-col items-center justify-center overflow-hidden border-b border-slate-400/15 bg-[#050911]">
        {/* Layers 1 & 2: Atmospheric corporate office glass windows + dusk skyline + matte desk reflection */}
        <HeroOfficeEnvironment
          sectionRef={heroRef}
          pointer={pointer}
          hoveredId={hoveredId}
          cubeElevationMV={cubeElevationMV}
          isRtl={isRtl}
        />

        {/* Optional background video layer if enabled */}
        {videoEnabled && (
          <div ref={mediaRef} aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
            <Image
              src={videoCopy.poster}
              alt=""
              fill
              preload={true}
              sizes="(min-width: 1408px) 1280px, 100vw"
              className="photo-grade object-cover object-[center_58%]"
            />
            {!reduced && (
              <video
                ref={videoRef}
                muted
                loop
                playsInline
                autoPlay
                preload="metadata"
                aria-hidden="true"
                disablePictureInPicture
                onPlaying={() => setVideoLoaded(true)}
                className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${
                  videoLoaded ? "opacity-100" : "opacity-0"
                }`}
              >
                <source src={videoCopy.sources.desktopWebm} type='video/webm; codecs="av01.0.08M.08"' />
                <source src={videoCopy.sources.desktopMp4} type="video/mp4" />
              </video>
            )}
            <div className="absolute inset-0 bg-[#050911]/55" />
          </div>
        )}

        {/* Balanced 2-Column Hero Grid: Left 48% Copy + CTAs | Right 52% 3D Cube Stage */}
        <div className="site-container relative z-10 grid items-center gap-6 pt-4 lg:grid-cols-[0.94fr_1.06fr] lg:gap-4">
          <div className="mx-auto max-w-4xl text-center lg:mx-0 lg:text-start">
            {/* Monospace glass eyebrow pill */}
            <div className="hero-eyebrow-enter mb-7 inline-flex">
              <span className="inline-flex items-center rounded-full border border-slate-400/20 bg-[#0B1221]/75 px-4 py-1.5 font-mono text-xs font-semibold tracking-wider text-[#94A3B8] uppercase backdrop-blur-md">
                {hero.eyebrow}
              </span>
            </div>

            {/* High-contrast display headline */}
            <h1 id="hero-title" className="type-hero split-heading mx-auto max-w-[14ch] text-[#F8FAFC] lg:mx-0">
              {titleWords.map((word, i) => (
                <Fragment key={`${word}-${i}`}>
                  {i > 0 && " "}
                  <span className="word-mask">
                    <span
                      className={i === titleWords.length - 1 ? "word-rise cloud-accent" : "word-rise"}
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      {word}
                    </span>
                  </span>
                </Fragment>
              ))}
            </h1>

            {/* Lead paragraph */}
            <p className="hero-lead-enter mx-auto mt-6 max-w-[38ch] text-lg text-[#94A3B8] md:text-[1.325rem] md:leading-snug lg:mx-0">
              {hero.lead}
            </p>

            {/* Primary Cobalt Magnetic CTA + Hairline Secondary CTA */}
            <div className="hero-cta-enter mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
              <Magnetic className="w-full sm:w-auto">
                <Link
                  href={hero.primaryCta.href}
                  className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-7 font-semibold text-[#F8FAFC] shadow-[0_8px_28px_-6px_rgba(37,99,235,0.65)] transition-colors hover:bg-[#1D4ED8]"
                >
                  <span>{hero.primaryCta.label}</span>
                  <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1">
                    →
                  </span>
                </Link>
              </Magnetic>
              <Link
                href={hero.secondaryCta.href}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-400/20 bg-[#0B1221]/70 px-6 font-semibold text-[#F8FAFC]/85 backdrop-blur-md transition-colors hover:border-[#38BDF8]/45 hover:bg-[#101A2E]/90 hover:text-[#F8FAFC]"
              >
                {hero.secondaryCta.label}
              </Link>
            </div>
          </div>

          {/* Layers 3, 4 & 5: Interactive 3D Oracle Cloud Cube + Orbital Rings + 6 Module Nodes */}
          <div ref={visualRef} className="cloud-stage mx-auto w-full">
            {visual ?? (
              <Hero3DStage
                locale={locale}
                pointer={pointer}
                hoveredId={hoveredId}
                onHover={setHoveredId}
                reduced={reduced}
                isInView={isInView && !paused}
                isMobile={isMobile}
                cubeElevationMV={cubeElevationMV}
              />
            )}
          </div>
        </div>

        {/* Bottom 4-Column Hairline Enterprise KPI Strip */}
        <div id="hero-stats" className="hero-stats-enter site-container relative z-10 mt-8 md:mt-10">
          <dl className="cloud-stats mx-auto grid grid-cols-2 overflow-hidden md:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-0 flex-col-reverse items-center justify-center px-2 py-3.5 text-center md:py-4"
              >
                <dt className="text-sm text-[#94A3B8] lg:whitespace-nowrap">{stat.label}</dt>
                <dd className="text-3xl font-bold tracking-tight text-[#F8FAFC] tabular-nums lg:text-[2rem]">
                  <CountUp value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Video Pause/Play Button (when background video is enabled) */}
        {videoEnabled && !reduced && (
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            aria-label={paused ? videoCopy.controls.play : videoCopy.controls.pause}
            className="glass squircle absolute bottom-4 end-4 z-20 inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-white/10 hover:text-white"
          >
            {paused ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            )}
          </button>
        )}
      </div>
    </section>
  );
}

export default HeroVideo;
