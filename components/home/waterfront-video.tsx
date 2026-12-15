"use client";

import { useEffect, useRef } from "react";
import {
  DAYLIGHT, SCHEDULE,
  clipUrl, heroLighting, localHour, paintHeroLighting,
} from "@/lib/hero-lighting";

/**
 * Local-time waterfront background for the homepage hero (port of C:\VIDEO\cvs-local-time.html;
 * phases, schedule and clip recipe in lib/hero-lighting.ts).
 *
 * The visitor's device clock picks two lighting phases and a smoothstep mix between them. The
 * stills of both phases are painted as CSS backgrounds of .waterfront (before first paint, by the
 * inline script in skyline-hero.tsx, then kept current here). On top, two video layers loop those
 * phases in sync and crossfade by the same mix, so the water keeps moving while the light changes
 * gradually through the day.
 *
 * A layer only loads and decodes video while it is part of the picture. Reduced motion, Save-Data
 * and the site's "Pause animations" control (data-motion-paused on <html>, WCAG 2.2.2) leave the
 * clock-driven stills; video also pauses off-screen and in background tabs.
 */

/** Below this opacity a layer is invisible: it shows its still instead of decoding video. */
const MIN_VIDEO_OPACITY = 0.02;
const PLAYBACK_RATE = 0.55;

type Layer = {
  video: HTMLVideoElement | null;
  /** Clip URL currently loaded in `video`. */
  clip: string;
  start: number;
  active: boolean;
  ready: boolean;
  opacity: number;
  zIndex: number;
};

export function WaterfrontVideo() {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const host = stage.closest<HTMLElement>(".skyline-hero") ?? stage;
    const root = document.documentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const pixels = window.innerWidth * (window.devicePixelRatio || 1);
    // A portrait hero crops the sides of a 16:9 frame. Its height can require
    // more source pixels than the viewport width alone would suggest.
    const density = window.devicePixelRatio || 1;
    const small = window.matchMedia("(max-width: 760px)").matches &&
      pixels <= 1280 && stage.clientHeight * density <= 720;
    const motionOff = () => motion.matches || root.dataset.motionPaused === "true";
    const stillsOnly = () => saveData || motionOff();

    let clockTimer: number | undefined;
    let onScreen = false;
    const showsVideo = (layer: Layer) =>
      layer.active && layer.opacity >= MIN_VIDEO_OPACITY && !stillsOnly();

    function playLayer(layer: Layer) {
      const v = layer.video;
      if (!v) return;
      if (!layer.ready || !showsVideo(layer) || document.hidden || !onScreen) {
        v.pause();
      } else if (v.paused) {
        v.play().catch(() => {}); // A browser that blocks autoplay still shows the clock-selected frame.
      }
    }

    function updateOpacity(layer: Layer) {
      const v = layer.video;
      if (!v) return;
      v.style.opacity = layer.ready && showsVideo(layer) ? layer.opacity.toFixed(3) : "0";
      v.style.zIndex = String(layer.zIndex);
    }

    function markReady(layer: Layer) {
      layer.ready = true;
      updateOpacity(layer);
      playLayer(layer);
    }

    function prepareLayer(layer: Layer) {
      const video = layer.video;
      if (!video || layer.ready || !showsVideo(layer) || video.readyState < 2 || video.seeking) return;
      // Align an incoming lighting layer once. The clips have the same length and the browser
      // loops them naturally, so the visible layer never needs to seek just to keep playing.
      const playing = layers.find(other => other !== layer && other.ready && showsVideo(other))?.video;
      if (playing && Math.abs(video.currentTime - playing.currentTime) > 0.08) {
        video.currentTime = playing.currentTime;
      } else {
        markReady(layer);
      }
    }

    function createVideo(layer: Layer) {
      const video = document.createElement("video");
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.defaultPlaybackRate = PLAYBACK_RATE;
      video.playbackRate = PLAYBACK_RATE;
      video.width = small ? 1280 : 1920;
      video.height = small ? 720 : 1080;
      video.preload = "auto";
      video.disablePictureInPicture = true;
      video.tabIndex = -1;
      video.setAttribute("aria-hidden", "true");
      video.style.opacity = "0";
      video.addEventListener("loadeddata", () => prepareLayer(layer));
      video.addEventListener("seeked", () => {
        if (!layer.ready && showsVideo(layer) && video.readyState >= 2) markReady(layer);
      });
      stage!.appendChild(video);
      layer.video = video;
      return video;
    }

    /** Loads or resumes a visible video, holding its last position while off-screen. */
    function syncVideo(layer: Layer) {
      if (!showsVideo(layer) || !onScreen || document.hidden) {
        layer.video?.pause();
        updateOpacity(layer);
        return;
      }

      const video = layer.video ?? createVideo(layer);
      const clip = clipUrl(layer.start, small);
      if (layer.clip !== clip) {
        layer.clip = clip;
        layer.ready = false;
        updateOpacity(layer);
        video.src = clip;
      } else if (layer.ready) {
        playLayer(layer);
      } else {
        prepareLayer(layer);
      }
    }

    const layers: Layer[] = [0, 1].map(() => ({
      video: null, clip: "", start: -1, active: false, ready: false, opacity: 0, zIndex: 0,
    }));

    function assign(layer: Layer, start: number, opacity: number, zIndex: number, active: boolean) {
      const moved = layer.start !== start;
      const wasShowing = showsVideo(layer);
      Object.assign(layer, { start, opacity, zIndex, active });
      if (moved) {
        // A layer that changes phase snaps to its new opacity: fading it would briefly show the
        // new phase's lighting at the old weight (or the old phase at the new one).
        layer.ready = false;
        layer.video?.pause();
        if (layer.video) layer.video.style.transition = "none";
      }
      updateOpacity(layer);
      if (moved && layer.video) {
        void layer.video.offsetWidth; // Commit the snapped opacity before restoring the fade.
        layer.video.style.transition = "";
      }
      if (wasShowing && !showsVideo(layer)) layer.ready = false;
      if (moved || wasShowing !== showsVideo(layer)) syncVideo(layer);
    }

    function updateClock() {
      const lighting = heroLighting(localHour(new Date()), SCHEDULE, DAYLIGHT, pixels);
      const { first, second, mix } = lighting;
      // Keep the layer already showing the new base phase (active first): when an hour boundary
      // passes, or both phases match, the running video stays put instead of reloading.
      const base = layers.find(layer => layer.active && layer.start === first)
        ?? layers.find(layer => layer.start === first) ?? layers[0];
      const top = layers.find(layer => layer !== base)!;
      assign(base, first, 1, 0, true);
      assign(top, second, mix, 1, first !== second);
      paintHeroLighting(host, stage!, lighting);
    }

    function resume() {
      window.clearInterval(clockTimer);
      updateClock();
      for (const layer of layers) syncVideo(layer);
      if (!document.hidden) clockTimer = window.setInterval(updateClock, 1000);
    }

    const visibility = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      if (entry.isIntersecting === onScreen) return;
      onScreen = entry.isIntersecting;
      resume();
    });
    // The footer "Pause animations" control (components/motion/motion-preferences.tsx).
    const pauseControl = new MutationObserver(resume);

    motion.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    visibility.observe(stage);
    pauseControl.observe(root, { attributes: true, attributeFilter: ["data-motion-paused"] });
    resume();

    return () => {
      window.clearInterval(clockTimer);
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      visibility.disconnect();
      pauseControl.disconnect();
      for (const layer of layers) {
        const v = layer.video;
        if (!v) continue;
        v.pause();
        v.removeAttribute("src");
        v.load(); // Release the network connection and decoder.
        v.remove();
      }
    };
  }, []);

  // The first-paint script (skyline-hero.tsx) sets the poster variables before hydration.
  return <div ref={stageRef} className="waterfront" suppressHydrationWarning />;
}
