"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

/**
 * Horizontal scroller with ‹ › buttons for mouse users (touch and trackpads scroll natively;
 * keyboard users tab through the cards). Buttons hide at either end.
 */
export default function RowScroller({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: smooth ? "smooth" : "auto" });
  };

  const btn =
    "absolute top-0 z-10 hidden h-full w-12 items-center justify-center from-background/95 to-transparent text-foreground " +
    "transition duration-300 hover:text-accent md:flex lg:w-16";

  return (
    <div className="group/row relative">
      <ul
        ref={ref}
        className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 pt-1 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8"
      >
        {children}
      </ul>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => page(-1)}
        className={cx(btn, "left-0 bg-gradient-to-r", edges.start ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100")}
        title={`Cuộn ${label} sang trái`}
      >
        <ChevronLeftIcon width={32} height={32} />
      </button>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => page(1)}
        className={cx(btn, "right-0 bg-gradient-to-l", edges.end ? "pointer-events-none opacity-0" : "opacity-0 group-hover/row:opacity-100")}
        title={`Cuộn ${label} sang phải`}
      >
        <ChevronRightIcon width={32} height={32} />
      </button>
    </div>
  );
}
