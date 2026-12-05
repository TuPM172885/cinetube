"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The sticky <header>. Sets data-scrolled once the page moves, so CSS can keep it transparent
 * over a hero (`[data-hero]` on the page, see globals.css) and solid everywhere else.
 */
export default function HeaderFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => el.toggleAttribute("data-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header ref={ref} className="site-header sticky top-0 z-40 transition-[background-color,border-color] duration-300">
      {children}
    </header>
  );
}
