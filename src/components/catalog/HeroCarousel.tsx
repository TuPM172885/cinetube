"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { HERO_AUTOPLAY_MS, shouldAutoplay, swipeStep, wrapIndex } from "./carousel";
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
 * a touch, keyboard focus, a hidden tab and prefers-reduced-motion. ←/→ work while focus is inside.
 */
export default function HeroCarousel({ slides, labels }: { slides: ReactNode[]; labels: string[] }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true);
  const hidden = useSyncExternalStore(subscribeVisibility, getHidden, () => true);
  const rootRef = useRef<HTMLElement>(null);
  /** Start of the current touch, and whether the last gesture was a swipe (its click is swallowed). */
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  /**
   * Hidden slides (and so their images) are mounted only once the page has loaded, so on a slow
   * phone connection the first slide's image (the LCP) does not share bandwidth with four others.
   * That happens well before the first autoplay step; a swipe or a dot mounts them at once.
   */
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (n < 2) return;
    let idle = 0;
    const mount = () => {
      idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(() => setWarm(true), { timeout: 2000 }) : window.setTimeout(() => setWarm(true), 200);
    };
    if (document.readyState === "complete") mount();
    else window.addEventListener("load", mount, { once: true });
    return () => {
      window.removeEventListener("load", mount);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
    };
  }, [n]);

  const playing = shouldAutoplay({ count: n, paused: hovered || focused || touching, reducedMotion, hidden });

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((i) => wrapIndex(i + 1, n)), HERO_AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  if (n === 0) return null;
  const go = (i: number) => {
    setWarm(true);
    setActive(wrapIndex(i, n));
  };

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
      // Touch: swipe left/right changes slide; vertical drags still scroll the page (touch-action: pan-y).
      onPointerDown={(e) => {
        if (e.pointerType !== "touch" || n < 2) return;
        touchStart.current = { x: e.clientX, y: e.clientY };
        swiped.current = false;
        setTouching(true);
      }}
      onPointerUp={(e) => {
        const start = touchStart.current;
        touchStart.current = null;
        setTouching(false);
        if (!start) return;
        const step = swipeStep(e.clientX - start.x, e.clientY - start.y);
        if (step !== 0) {
          swiped.current = true;
          go(active + step);
        }
      }}
      onPointerCancel={() => {
        touchStart.current = null;
        setTouching(false);
      }}
      onClickCapture={(e) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      className="relative isolate -mt-16 touch-pan-y overflow-hidden"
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
            {i === 0 || i === active || warm ? slide : null}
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
                className="group/dot grid h-11 place-items-center px-1 sm:h-6 sm:px-0.5"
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
