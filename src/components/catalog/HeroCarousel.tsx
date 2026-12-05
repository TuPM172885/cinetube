"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { HERO_AUTOPLAY_MS, shouldAutoplay, wrapIndex } from "./carousel";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}
const getHidden = () => document.hidden;

/**
 * Home hero carousel. Slides are server-rendered and stacked in one grid cell; only the
 * active one is visible and interactive (others are inert). Autoplay pauses on hover,
 * keyboard focus, a hidden tab and prefers-reduced-motion. ←/→ work while focus is inside.
 */
export default function HeroCarousel({ slides, labels }: { slides: ReactNode[]; labels: string[] }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true);
  const hidden = useSyncExternalStore(subscribeVisibility, getHidden, () => true);
  const rootRef = useRef<HTMLElement>(null);

  const playing = shouldAutoplay({ count: n, paused: hovered || focused, reducedMotion, hidden });

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((i) => wrapIndex(i + 1, n)), HERO_AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  if (n === 0) return null;
  const go = (i: number) => setActive(wrapIndex(i, n));

  return (
    <section
      ref={rootRef}
      data-hero
      aria-roledescription="carousel"
      aria-label="Phim nổi bật"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        else if (e.key === "ArrowLeft") go(active - 1);
      }}
      className="relative isolate -mt-16 overflow-hidden"
    >
      <div className="grid">
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${n}: ${labels[i] ?? ""}`}
            aria-hidden={i !== active}
            inert={i !== active}
            className={cx(
              "[grid-area:1/1] transition-opacity duration-700 ease-cinema",
              i === active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {slide}
          </div>
        ))}
      </div>

      {n > 1 ? (
        <div className="absolute inset-x-0 bottom-6 z-20 mx-auto flex max-w-7xl items-center justify-end gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5" role="group" aria-label="Chọn phim nổi bật">
            {labels.map((label, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Phim ${i + 1}: ${label}`}
                aria-current={i === active ? "true" : undefined}
                className="group/dot grid h-6 place-items-center px-0.5"
              >
                <span
                  className={cx(
                    "block h-1.5 rounded-full transition-all duration-300 ease-cinema",
                    i === active ? "w-7 bg-accent" : "w-3 bg-white/35 group-hover/dot:bg-white/70",
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(active - 1)}
            aria-label="Phim trước"
            className="hidden size-9 place-items-center rounded-full border border-line-strong bg-black/40 text-foreground backdrop-blur transition hover:border-accent hover:text-accent sm:grid"
          >
            <ChevronLeftIcon width={18} height={18} />
          </button>
          <button
            type="button"
            onClick={() => go(active + 1)}
            aria-label="Phim tiếp theo"
            className="hidden size-9 place-items-center rounded-full border border-line-strong bg-black/40 text-foreground backdrop-blur transition hover:border-accent hover:text-accent sm:grid"
          >
            <ChevronRightIcon width={18} height={18} />
          </button>
        </div>
      ) : null}
    </section>
  );
}
