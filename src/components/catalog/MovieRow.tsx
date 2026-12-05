import Link from "next/link";
import type { MovieCard } from "@/lib/types";
import MovieCardItem from "@/components/catalog/MovieCardItem";
import { ChevronRightIcon } from "@/components/ui/Icons";

const ROW_SIZES = "(min-width: 640px) 176px, 144px";

/** Titled, horizontally scrollable row of cards (home page). */
export default function MovieRow({
  id,
  title,
  movies,
  href,
  progress,
}: {
  id: string;
  title: string;
  movies: MovieCard[];
  href?: string;
  /** Optional watched fraction per movie id. */
  progress?: Record<string, number>;
}) {
  if (movies.length === 0) return null;
  const headingId = `row-${id}`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <h2 id={headingId} className="text-lg font-bold tracking-tight text-white sm:text-xl">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-muted hover:text-accent"
          >
            Xem tất cả
            <ChevronRightIcon width={16} height={16} />
            <span className="sr-only">: {title}</span>
          </Link>
        ) : null}
      </div>
      <ul className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8">
        {movies.map((movie) => (
          <li key={movie.id} className="w-36 shrink-0 snap-start sm:w-44">
            <MovieCardItem movie={movie} sizes={ROW_SIZES} progress={progress?.[movie.id]} />
          </li>
        ))}
      </ul>
    </section>
  );
}
