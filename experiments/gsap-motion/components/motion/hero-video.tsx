"use client";

import { Fragment } from "react";
import React, { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, ScrollTrigger } from "./gsap";
import { useMotionPreferences } from "./motion-preferences";
import { CountUp } from "./count-up";
import { Magnetic } from "./magnetic";
import { motion as motionCopy, type home } from "@/content/site";

interface HeroVideoProps {
  hero: typeof home.hero;
  stats: typeof home.stats;
  /** Server-rendered hero visual (the people-network), shown between the copy and the stats. */
  visual?: ReactNode;
}

export function HeroVideo({ hero, stats, visual }: HeroVideoProps) {
  const { reduced, paused, togglePause } = useMotionPreferences();
  const heroRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDListElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);

  const videoEnabled = motionCopy.heroVideo.enabled;

  // Video play/pause management
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoEnabled) return;

    if (reduced || paused) {
      video.pause();
      return;
    }

    // Check Save-Data
    const nav = navigator as unknown as { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) {
      video.pause();
      return;
    }

    // Play only when tab is visible and hero is on screen
    const handleVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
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

  // Scroll exit animation via GSAP scrub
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
      if (copyRef.current) {
        tl.to(copyRef.current, { y: -60, autoAlpha: 0, ease: "none" }, 0);
      }
      if (visualRef.current) {
        tl.to(visualRef.current, { y: -40, opacity: 0.25, ease: "none" }, 0);
      }
      if (statsRef.current) {
        tl.to(statsRef.current, { y: -24, ease: "none" }, 0);
      }
    }, heroRef);

    return () => ctx.revert();
  }, [reduced]);

  // Split title words for the CSS mask rise animation
  const titleWords = hero.title.split(" ");

  return (
    <section
      id="hero-section"
      ref={heroRef}
      aria-labelledby="hero-title"
      className="relative p-2 md:p-3 overflow-x-clip"
    >
      <div className="squircle relative flex min-h-[92svh] flex-col items-center justify-between overflow-hidden rounded-feature border border-hairline bg-raised haze-top px-4 pb-8 pt-16 sm:px-6 md:pb-12 md:pt-24 lg:px-12">
        {/* Background media: only when a hero video is enabled (D-M4). Otherwise the
            panel is the calm royal surface and the people-network is the visual. */}
        {videoEnabled && (
        <div
          ref={mediaRef}
          aria-hidden="true"
          className="absolute inset-0 z-0 overflow-hidden"
        >
          {/* LCP Poster Image using Next 16 preload */}
          <Image
            src={motionCopy.heroVideo.poster}
            alt=""
            fill
            preload={true}
            sizes="(min-width: 1408px) 1280px, 100vw"
            className="photo-grade object-cover object-[center_58%]"
          />

          {/* Autoplaying looping video (fades in on playing) */}
          {videoEnabled && !reduced && (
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
              <source
                src={motionCopy.heroVideo.sources.desktopWebm}
                type='video/webm; codecs="av01.0.08M.08"'
              />
              <source
                src={motionCopy.heroVideo.sources.desktopMp4}
                type="video/mp4"
              />
            </video>
          )}

          {/* Navy scrim and color grade overlays */}
          <div className="absolute inset-0 bg-action/40 mix-blend-soft-light" />
          <div className="absolute inset-0 bg-linear-to-t from-canvas/90 via-canvas/40 via-55% to-canvas/70" />
        </div>
        )}

        {/* Copy + people-network: stacked on phones, side by side from lg (all above the fold) */}
        <div className="relative z-10 my-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div
          ref={copyRef}
          className="mx-auto max-w-4xl text-center lg:mx-0 lg:text-left"
        >
          {/* Eyebrow chip */}
          <div className="hero-eyebrow-enter mb-7 inline-flex">
            <span className="glass squircle inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider text-accent-line uppercase">
              {hero.eyebrow}
            </span>
          </div>

          {/* Heading with pre-split words for CSS entrance */}
          <h1
            id="hero-title"
            className="type-hero split-heading mx-auto max-w-[14ch] lg:mx-0"
          >
            {titleWords.map((word, i) => (
              <Fragment key={`${word}-${i}`}>
                {i > 0 && " "}
                <span className="word-mask">
                  <span className="word-rise" style={{ "--i": i } as React.CSSProperties}>
                    {word}
                  </span>
                </span>
              </Fragment>
            ))}
          </h1>

          {/* Lead paragraph */}
          <p className="hero-lead-enter mx-auto mt-6 max-w-[38ch] lg:mx-0 text-lg text-ink-2 md:text-[1.375rem] md:leading-snug">
            {hero.lead}
          </p>

          {/* CTAs */}
          <div className="hero-cta-enter mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <Magnetic className="w-full sm:w-auto">
              <Link
                href={hero.primaryCta.href}
                className="inline-flex w-full min-h-11 items-center justify-center rounded-full bg-action px-7 font-semibold text-white shadow-action transition-colors hover:bg-action-hover"
              >
                {hero.primaryCta.label}
              </Link>
            </Magnetic>
            <Link
              href={hero.secondaryCta.href}
              className="glass squircle inline-flex min-h-11 items-center justify-center rounded-full px-6 font-semibold text-ink transition-colors hover:bg-white/10"
            >
              {hero.secondaryCta.label}
            </Link>
          </div>
        </div>

        {/* People-network: scatter → org chart → organisational cloud (CSS, ~3 s) */}
        {visual && (
          <div ref={visualRef} className="mx-auto w-full max-w-xl lg:max-w-none">
            {visual}
          </div>
        )}
        </div>

        {/* Stats Glass Strip (anchored to bottom edge) */}
        <div id="hero-stats" className="hero-stats-enter relative z-10 mt-8 w-full max-w-4xl md:mt-10">
          <dl
            ref={statsRef}
            className="glass squircle mx-auto grid grid-cols-2 overflow-hidden rounded-card lg:flex lg:justify-around lg:rounded-full"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col-reverse items-center justify-center px-4 py-5 lg:px-9 lg:py-4 [&:not(:first-child)]:lg:border-l lg:border-hairline max-lg:odd:border-r max-lg:border-hairline max-lg:[&:nth-child(-n+2)]:border-b"
              >
                <dt className="text-sm text-ink-3 lg:whitespace-nowrap">{stat.label}</dt>
                <dd className="text-3xl font-bold tracking-tight text-ink lg:text-[2rem]">
                  <CountUp value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Video Pause/Play Button (WCAG 2.2.2 - bottom-right of hero) */}
        {videoEnabled && !reduced && (
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            aria-label={paused ? motionCopy.heroVideo.controls.play : motionCopy.heroVideo.controls.pause}
            className="glass squircle absolute bottom-4 right-4 z-20 inline-flex size-11 items-center justify-center rounded-full text-ink hover:text-white hover:bg-white/10"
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
