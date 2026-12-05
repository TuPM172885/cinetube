"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/sources", label: "Nguồn YouTube" },
  { href: "/admin/movies", label: "Phim" },
  { href: "/admin/logs", label: "Nhật ký đồng bộ" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-neutral-800" aria-label="Quản trị">
      {LINKS.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={
              "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition " +
              (active ? "border-red-600 text-white" : "border-transparent text-neutral-400 hover:text-white")
            }
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
