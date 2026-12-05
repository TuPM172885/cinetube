"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "./cx";

export type TabItem = {
  href: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Also active on sub-paths (e.g. /admin/movies/123). Default: exact match only. */
  matchPrefix?: boolean;
};

export function isTabActive(pathname: string, item: Pick<TabItem, "href" | "matchPrefix">): boolean {
  if (pathname === item.href) return true;
  return Boolean(item.matchPrefix) && pathname.startsWith(item.href.endsWith("/") ? item.href : `${item.href}/`);
}

/**
 * Route-based tabs (each tab is a page). `variant="underline"` for page sections,
 * `"pill"` for compact toolbars. Marks the current tab with aria-current="page".
 */
export function TabNav({
  items,
  label,
  variant = "underline",
  className,
}: {
  items: TabItem[];
  label: string;
  variant?: "underline" | "pill";
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={label}
      className={cx(
        "scrollbar-none flex gap-1 overflow-x-auto",
        variant === "underline" ? "border-b border-line" : "rounded-full border border-line bg-surface/70 p-1",
        className,
      )}
    >
      {items.map((item) => {
        const active = isTabActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "inline-flex shrink-0 items-center gap-2 text-sm font-medium transition duration-200 ease-cinema",
              variant === "underline"
                ? cx(
                    "-mb-px border-b-2 px-4 py-2.5",
                    active ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground",
                  )
                : cx(
                    "rounded-full px-4 py-1.5",
                    active ? "bg-accent text-accent-foreground" : "text-muted hover:bg-white/10 hover:text-foreground",
                  ),
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
