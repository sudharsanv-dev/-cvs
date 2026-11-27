"use client";
/**
 * Pattern F — morphing glass "island" (Dynamic-Island-style widget).
 *
 * A small pill with two "eyes" morphs into a glass card on hover / focus / tap.
 * Cards swipe horizontally (drag or arrow keys). The glass takes the dominant colour
 * of the current artwork through a registered CSS custom property, so the tint
 * cross-fades instead of snapping.
 *
 * Needs: motion (motion/react), fast-average-color. CSS for .glass-island lives in
 * references/glass-island.md -> paste into globals.css.
 *
 * Usage:
 *   <GlassIsland label="Now playing" cards={[
 *     { id: "a", title: "Golden Hour", subtitle: "Nova Lane", art: "/art/golden.jpg" },
 *     { id: "b", title: "Focus", subtitle: "25:00 left", content: <TimerFace /> },
 *   ]} />
 */
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import { FastAverageColor } from "fast-average-color";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type IslandCard = {
  id: string;
  title: string;
  subtitle?: string;
  /** Same-origin (or CORS-enabled) image; its dominant colour tints the glass. */
  art?: string;
  /** Custom body instead of the default media layout. */
  content?: ReactNode;
};

const spring = { type: "spring", visualDuration: 0.45, bounce: 0.22 } as const;

const slide: Variants = {
  enter: (dir: number) => ({ x: dir * 48, opacity: 0, filter: "blur(6px)" }),
  center: { x: 0, opacity: 1, filter: "blur(0px)" },
  exit: (dir: number) => ({ x: dir * -48, opacity: 0, filter: "blur(6px)" }),
};

export function GlassIsland({ cards, label = "Live activity" }: { cards: IslandCard[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [[index, dir], setPage] = useState<[number, number]>([0, 0]);
  const rootRef = useRef<HTMLDivElement>(null);
  const card = cards[index];

  const go = (d: number) => setPage(([i]) => [(i + d + cards.length) % cards.length, d]);

  // adaptive tint from artwork
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !card?.art) return;
    const fac = new FastAverageColor();
    let cancelled = false;
    fac
      .getColorAsync(card.art, { algorithm: "dominant", crossOrigin: "anonymous", silent: true })
      .then((c) => {
        if (!cancelled && !c.error) el.style.setProperty("--tint", c.hex);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      fac.destroy();
    };
  }, [card?.art]);

  // The island itself is the focus target (tabIndex 0). Nothing focusable is swapped out
  // on open/close, so keyboard focus never falls back to <body> mid-interaction.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      setOpen(false);
      rootRef.current?.focus(); // pull focus back from any control inside a custom card
      return;
    }
    if (!open && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      {/* full-width flex wrapper centres the island without transforms that fight layout animation */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4">
        <motion.div
          ref={rootRef}
          layout
          role="group"
          aria-label={`${label}${cards.length > 1 ? ", use arrow keys to switch" : ""}`}
          tabIndex={0}
          onHoverStart={() => setOpen(true)}
          onHoverEnd={() => setOpen(false)}
          onClick={() => setOpen(true)}
          onFocus={(e) => {
            // only when focus arrives from outside (Escape re-focuses from inside without reopening)
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(true);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
          }}
          onKeyDown={onKeyDown}
          className="glass-island pointer-events-auto overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          style={{ borderRadius: open ? 30 : 999, width: open ? "min(440px, 100%)" : 132 }}
        >
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            {open && card ? (
              <motion.div
                key={card.id}
                layout="position"
                custom={dir}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                drag={cards.length > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.35}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 400) go(info.offset.x < 0 ? 1 : -1);
                }}
                className="flex cursor-grab items-center gap-4 p-4 active:cursor-grabbing"
              >
                {card.content ?? (
                  <>
                    {card.art && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={card.art} alt="" draggable={false} className="size-16 shrink-0 rounded-2xl object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold">{card.title}</p>
                      {card.subtitle && <p className="truncate text-sm opacity-70">{card.subtitle}</p>}
                    </div>
                  </>
                )}
                {cards.length > 1 && (
                  <p className="ml-auto shrink-0 text-xs tabular-nums opacity-60" aria-live="polite">
                    {index + 1}/{cards.length}
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="pill"
                aria-hidden="true"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(4px)" }}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-2"
              >
                <span className="size-1.5 rounded-full bg-white/90" />
                <span className="size-1.5 rounded-full bg-white/90" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
