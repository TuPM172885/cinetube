import Link from "next/link";
import type { MovieCard } from "@/lib/types";
import MovieCardItem from "@/components/catalog/MovieCardItem";
import RowScroller from "@/components/catalog/RowScroller";
import { ROW_ITEM_WIDTH, ROW_SIZES, listVariant } from "@/components/catalog/card-variant";
import { cx } from "@/components/ui/cx";
import { ChevronRightIcon } from "@/components/ui/Icons";

/** Titled, horizontally scrollable row of cards (home page). `ranked` shows big 1…N numbers. */
export default function MovieRow({
  id,
  title,
  movies,
  href,
  progress,
  ranked = false,
}: {
  id: string;
  title: string;
  movies: MovieCard[];
  href?: string;
  /** Optional watched fraction per movie id. */
  progress?: Record<string, number>;
  ranked?: boolean;
}) {
  if (movies.length === 0) return null;
  const headingId = `row-${id}`;
  const variant = listVariant(movies);
  const items = ranked ? movies.slice(0, 10) : movies;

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
        {items.map((movie, i) => (
          // `relative` keeps the sr-only rank label inside the scroller (else it widens the page on mobile).
          <li key={movie.id} className={cx("relative shrink-0 snap-start", ranked && "flex items-end")}>
            {ranked ? (
              <span
                aria-hidden="true"
                className="-mr-3 mb-12 select-none text-[5.5rem] font-black leading-[0.8] text-transparent [-webkit-text-stroke:2px_rgb(255_255_255/0.35)] sm:text-[7rem]"
              >
                {i + 1}
              </span>
            ) : null}
            <div className={ROW_ITEM_WIDTH[variant]}>
              {ranked ? <span className="sr-only">Hạng {i + 1}: </span> : null}
              <MovieCardItem movie={movie} variant={variant} sizes={ROW_SIZES[variant]} progress={progress?.[movie.id]} />
            </div>
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
