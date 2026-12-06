"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon, FilterIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

/**
 * Phones (< md): the catalog filters live in a bottom sheet behind a "Bộ lọc" button, so the grid
 * starts right under the search field. A native modal <dialog> gives focus trapping, Escape and an
 * inert page. Filter chips are links: tapping one re-renders the server catalog while the sheet
 * stays open (its counts and the result total update), "Xem kết quả" closes it.
 */
export default function FilterSheet({
  activeCount,
  total,
  clear,
  children,
}: {
  activeCount: number;
  total: number;
  /** "Xóa bộ lọc" link, or null when nothing is active. */
  clear: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  // Rotating / resizing past md shows the inline filters: don't leave a modal sheet behind.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem)");
    const onChange = () => mq.matches && ref.current?.close();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog"
        className={cx(
          "inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition md:hidden",
          activeCount > 0 ? "border-accent bg-accent/15 text-accent" : "border-line bg-white/5 text-foreground",
        )}
      >
        <FilterIcon width={18} height={18} />
        Bộ lọc
        {activeCount > 0 ? (
          <span className="grid size-5 place-items-center rounded-full bg-accent text-[0.6875rem] font-bold text-accent-foreground">
            {activeCount}
          </span>
        ) : null}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="filter-sheet-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className={cx(
          "inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none rounded-t-2xl border-t border-line bg-surface p-0 text-foreground shadow-pop",
          "backdrop:bg-black/70 open:flex open:animate-slide-up open:flex-col md:hidden",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <h2 id="filter-sheet-title" className="text-base font-bold">
            Bộ lọc
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng bộ lọc"
            className="-mr-2 grid size-11 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-foreground"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
        <div className="flex items-center gap-3 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex-1">{clear}</div>
          <button
            type="button"
            onClick={close}
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground"
          >
            {total > 0 ? `Xem ${total.toLocaleString("vi-VN")} bộ` : "Đóng"}
          </button>
        </div>
      </dialog>
    </>
  );
}
