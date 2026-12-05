// Shared by server and client header pieces: no "use client" here on purpose.
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export type NavItem = { href: string; label: string; match: "exact" | "prefix" | "none" };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Trang chủ", match: "exact" },
  { href: "/movies", label: "Kho phim", match: "prefix" },
  { href: "/movies?sort=popular", label: "Xem nhiều", match: "none" },
  { href: "/series", label: "Phim AI", match: "prefix" },
];

export function isNavActive(pathname: string | null, item: Pick<NavItem, "href" | "match">): boolean {
  if (!pathname || item.match === "none") return false;
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export const navLinkClass = (active: boolean) =>
  cx(
    "relative whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition duration-200 ease-cinema",
    active ? "bg-white/10 text-foreground" : "text-foreground/75 hover:text-foreground",
  );

/** Pure view: Suspense fallback (pathname null → nothing active) and body of <NavLinks>. */
export function NavLinksView({ pathname, genreMenu }: { pathname: string | null; genreMenu: ReactNode }) {
  const [home, catalog, popular, series] = NAV_ITEMS;
  const link = (item: NavItem) => {
    const active = isNavActive(pathname, item);
    return (
      <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={navLinkClass(active)}>
        {item.label}
      </Link>
    );
  };
  return (
    <>
      {link(home)}
      {link(catalog)}
      {link(series)}
      {genreMenu}
      {link(popular)}
    </>
  );
}
