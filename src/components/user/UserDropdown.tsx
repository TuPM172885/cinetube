"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/auth/actions";

export default function UserDropdown({ name, email, isAdmin }: { name: string; email: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  // Close after navigating to another page.
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (name.trim()[0] ?? email[0] ?? "?").toUpperCase();
  const itemClass = "block rounded-md px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-800 hover:text-white";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpenedAt(pathname);
          setOpen((o) => !o);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu tài khoản"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm text-neutral-200 hover:bg-neutral-800"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
          {initial}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
        <span aria-hidden className={`text-xs text-neutral-400 transition ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-neutral-800 bg-neutral-900 p-1 shadow-xl"
        >
          <div className="border-b border-neutral-800 px-3 py-2">
            <p className="truncate text-sm font-medium text-white">{name}</p>
            <p className="truncate text-xs text-neutral-400">{email}</p>
          </div>
          <div className="py-1">
            <Link href="/me/watchlist" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              Danh sách của tôi
            </Link>
            <Link href="/me/history" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              Lịch sử xem
            </Link>
            {isAdmin && (
              <Link href="/admin" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
                Quản trị
              </Link>
            )}
          </div>
          <form action={logoutAction} className="border-t border-neutral-800 pt-1">
            <button type="submit" role="menuitem" className={`${itemClass} w-full text-left`}>
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
