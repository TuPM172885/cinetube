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
  const itemClass = "block rounded-lg px-3 py-2 text-sm text-foreground/85 transition hover:bg-white/5 hover:text-accent";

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
        className="flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-3 text-sm text-foreground/90 transition hover:border-line hover:bg-white/5"
      >
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-strong text-xs font-extrabold text-accent-foreground">
          {initial}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
        <span aria-hidden className={`text-xs text-muted transition ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-60 animate-scale-in rounded-2xl border border-line bg-surface-2/95 p-1.5 shadow-pop backdrop-blur"
        >
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-foreground">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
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
          <form action={logoutAction} className="border-t border-line pt-1">
            <button type="submit" role="menuitem" className={`${itemClass} w-full text-left`}>
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
