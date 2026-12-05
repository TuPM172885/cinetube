import Link from "next/link";
import type { SeriesCard as SeriesCardData } from "@/lib/series/catalog";
import RowScroller from "@/components/catalog/RowScroller";
import { ROW_ITEM_WIDTH, ROW_SIZES } from "@/components/catalog/card-variant";
import { ChevronRightIcon } from "@/components/ui/Icons";
import SeriesCard from "./SeriesCard";

/** Home-page row of series, newest episode first. Without `href` there is no "Xem tất cả" link. */
export default function SeriesRow({
  id,
  title,
  series,
  href,
}: {
  id: string;
  title: string;
  series: (SeriesCardData & { newCount?: number })[];
  href?: string;
}) {
  if (series.length === 0) return null;
  const headingId = `row-${id}`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <h2 id={headingId} className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        {href ? (
        <Link
          href={href}
          className="group/more inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-muted transition hover:text-accent"
        >
          Xem tất cả
          <ChevronRightIcon width={16} height={16} className="transition group-hover/more:translate-x-0.5" />
          <span className="sr-only">: {title}</span>
        </Link>
        ) : null}
      </div>
      <RowScroller label={title}>
        {series.map((s) => (
          <li key={s.id} className="relative shrink-0 snap-start">
            <div className={ROW_ITEM_WIDTH.landscape}>
              <SeriesCard series={s} sizes={ROW_SIZES.landscape} />
            </div>
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
