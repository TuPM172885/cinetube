"use client";

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import { ChipLink } from "@/components/ui/Badge";
import { fieldClasses } from "@/components/ui/Input";
import { CloseIcon, MenuIcon, SearchIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import BrandMark from "./BrandMark";
import { NAV_ITEMS } from "./nav-shared";

/**
 * Hamburger + slide-in drawer for small screens. A native modal <dialog> gives focus
 * trapping, Escape to close and an inert page for free.
 */
export default function MobileNav({ genres }: { genres: Array<{ slug: string; name: string }> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label="Mở menu"
        aria-haspopup="dialog"
        className="grid size-10 place-items-center rounded-full text-foreground/85 transition hover:bg-white/10 md:hidden"
      >
        <MenuIcon />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        // Click on the backdrop (the dialog element itself, outside the panel) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className={cx(
          "m-0 h-dvh max-h-none w-[min(22rem,88vw)] max-w-none bg-transparent p-0 text-foreground",
          "backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-slide-up",
        )}
      >
        <div className="flex h-full flex-col gap-6 overflow-y-auto border-r border-line bg-surface p-5 shadow-pop">
          <div className="flex items-center justify-between">
            <Link href="/" onClick={close} className="flex items-center gap-2" aria-label="CineTube — Trang chủ">
              <BrandMark size={28} />
              <span className="text-lg font-extrabold tracking-tight">
                Cine<span className="text-accent">Tube</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label="Đóng menu"
              className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-foreground"
            >
              <CloseIcon />
            </button>
          </div>

          <Form action="/movies" role="search" aria-label="Tìm phim" className="relative" onSubmit={close}>
            <label htmlFor="drawer-search" className="sr-only">
              Tìm phim
            </label>
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width={16} height={16} />
            <input
              id="drawer-search"
              type="search"
              name="q"
              placeholder="Tìm phim…"
              maxLength={100}
              enterKeyHint="search"
              className={cx(fieldClasses, "rounded-full pl-10")}
            />
          </Form>

          <nav aria-label="Điều hướng chính (di động)">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="block rounded-xl px-3 py-2.5 text-base font-semibold text-foreground/90 transition hover:bg-white/5 hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/genres"
                  onClick={close}
                  className="block rounded-xl px-3 py-2.5 text-base font-semibold text-foreground/90 transition hover:bg-white/5 hover:text-accent"
                >
                  Tất cả thể loại
                </Link>
              </li>
            </ul>
          </nav>

          {genres.length > 0 ? (
            <section aria-labelledby="drawer-genres" className="space-y-3">
              <h2 id="drawer-genres" className="text-caption font-semibold uppercase tracking-[0.2em] text-subtle">
                Thể loại
              </h2>
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => (
                  <ChipLink key={g.slug} href={`/genres/${g.slug}`} onClick={close}>
                    {g.name}
                  </ChipLink>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
