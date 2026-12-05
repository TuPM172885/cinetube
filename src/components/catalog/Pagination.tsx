import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

/** Page numbers to show: first, last, current ±1, with "…" gaps. */
export function pageWindow(page: number, pageCount: number): Array<number | "gap"> {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  for (const p of sorted) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && p - prev > 1) out.push(p - prev === 2 ? prev + 1 : "gap");
    out.push(p);
  }
  return out;
}

const itemClass =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-medium transition duration-200 ease-cinema";
const idle = "border border-line bg-surface/70 text-foreground/85 hover:border-accent/60 hover:text-accent";

export default function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Phân trang" className="flex justify-center pt-2">
      <ul className="flex flex-wrap items-center gap-1.5">
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className={cx(itemClass, idle)} rel="prev">
              <ChevronLeftIcon width={16} height={16} />
              <span className="sr-only sm:not-sr-only sm:ml-1">Trước</span>
            </Link>
          ) : null}
        </li>
        {pageWindow(page, pageCount).map((p, i) =>
          p === "gap" ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
              …
            </li>
          ) : (
            <li key={p}>
              {p === page ? (
                <span aria-current="page" className={cx(itemClass, "bg-accent text-accent-foreground shadow-glow")}>
                  <span className="sr-only">Trang </span>
                  {p}
                </span>
              ) : (
                <Link href={hrefFor(p)} className={cx(itemClass, idle)}>
                  <span className="sr-only">Trang </span>
                  {p}
                </Link>
              )}
            </li>
          ),
        )}
        <li>
          {page < pageCount ? (
            <Link href={hrefFor(page + 1)} className={cx(itemClass, idle)} rel="next">
              <span className="sr-only sm:not-sr-only sm:mr-1">Sau</span>
              <ChevronRightIcon width={16} height={16} />
            </Link>
          ) : null}
        </li>
      </ul>
    </nav>
  );
}
