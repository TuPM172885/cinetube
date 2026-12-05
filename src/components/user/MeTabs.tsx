"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/me/watchlist", label: "Danh sách của tôi" },
  { href: "/me/history", label: "Lịch sử xem" },
];

export default function MeTabs() {
  const pathname = usePathname();
  return (
    <nav className="mt-4 flex gap-1 border-b border-neutral-800" aria-label="Tài khoản">
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium transition " +
              (active ? "border-red-600 text-white" : "border-transparent text-neutral-400 hover:text-white")
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
