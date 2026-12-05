"use client";
// Disclosure menu of genres in the header. Native <details>/<summary> keeps it
// keyboard-usable without JS; the handlers add Escape / outside-click / close-on-select.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ChevronDownIcon } from "@/components/ui/Icons";

export default function GenreMenu({ genres }: { genres: Array<{ slug: string; name: string }> }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => {
      if (ref.current) ref.current.open = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        close();
        ref.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <details ref={ref} className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-white/80 hover:text-white [&::-webkit-details-marker]:hidden">
        Thể loại
        <ChevronDownIcon width={16} height={16} className="transition group-open:rotate-180" />
      </summary>
      <div className="absolute left-0 z-50 mt-2 w-72 rounded-xl border border-white/10 bg-surface-2 p-2 shadow-2xl shadow-black/60">
        {genres.length === 0 ? (
          <p className="px-3 py-2 text-sm text-muted">Chưa có thể loại.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-0.5">
            {genres.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/genres/${g.slug}`}
                  onClick={() => {
                    if (ref.current) ref.current.open = false;
                  }}
                  className="block rounded-md px-3 py-2 text-sm text-white/85 hover:bg-white/5 hover:text-accent"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/genres"
          onClick={() => {
            if (ref.current) ref.current.open = false;
          }}
          className="mt-1 block rounded-md border-t border-white/10 px-3 pt-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wide text-accent hover:underline"
        >
          Tất cả thể loại
        </Link>
      </div>
    </details>
  );
}
