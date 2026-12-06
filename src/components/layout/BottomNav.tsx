"use client";
// Thumb-friendly tab bar for phones (< md). Hides while scrolling down, returns on scroll up,
// and fades out while the watch page is dimmed (see .bottom-nav in globals.css).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ComponentType, type SVGProps } from "react";
import { FilmIcon, HomeIcon, SearchIcon, SparklesIcon, UserIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import { isNavActive, type NavItem } from "./nav-shared";

type Tab = NavItem & { icon: ComponentType<SVGProps<SVGSVGElement>> };

export const BOTTOM_TABS: Tab[] = [
  { href: "/", label: "Trang chủ", match: "exact", icon: HomeIcon },
  { href: "/?format=new#tat-ca", label: "Tập mới", match: "none", icon: SparklesIcon },
  { href: "/#tat-ca", label: "Kho phim", match: "none", icon: FilmIcon },
  { href: "/#filter-q", label: "Tìm kiếm", match: "none", icon: SearchIcon },
  { href: "/me", label: "Của tôi", match: "prefix", icon: UserIcon },
];

/** Scrolled down by more than this many px since the last direction change → hide. */
const HIDE_AFTER_PX = 12;

export function BottomNavView({ pathname }: { pathname: string | null }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < HIDE_AFTER_PX) return;
      el.toggleAttribute("data-hidden", y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      ref={ref}
      aria-label="Điều hướng nhanh"
      className={cx(
        "bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background/90 backdrop-blur-lg md:hidden",
        "pb-[env(safe-area-inset-bottom)] data-[hidden]:translate-y-full",
      )}
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {BOTTOM_TABS.map((t) => {
          const active = isNavActive(pathname, t);
          const Icon = t.icon;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition-colors",
                  active ? "text-accent" : "text-muted hover:text-foreground",
                )}
              >
                <Icon width={22} height={22} strokeWidth={active ? 2.25 : 1.75} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Needs a <Suspense> parent (usePathname); the fallback is <BottomNavView pathname={null} />. */
export default function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}
