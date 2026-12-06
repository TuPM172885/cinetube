import Link from "next/link";
import type { MovieCard } from "@/lib/types";
import { formatDuration, formatRating, formatYear } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { PlayIcon, StarIcon } from "@/components/ui/Icons";

/** Compact one-per-row list view of the catalog (`?view=list`). */
export default function MovieList({ movies, emptyText }: { movies: MovieCard[]; emptyText: string }) {
  if (movies.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/50">
      {movies.map((m, i) => {
        const rating = formatRating(m.rating);
        return (
          <li key={m.id} className="animate-fade-in">
            <Link href={`/movies/${m.slug}`} className="group flex items-center gap-4 p-3 transition hover:bg-white/5 active:bg-white/10 sm:p-4">
              <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line sm:w-48">
                <MovieImage
                  src={m.thumbnailUrl}
                  alt=""
                  sizes="(min-width: 640px) 192px, 128px"
                  eager={i < 4}
                  className="object-cover transition-transform duration-500 ease-cinema group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="line-clamp-2 font-semibold text-foreground group-hover:text-accent-strong">{m.title}</h3>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted sm:text-sm">
                  {rating ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-accent">
                      <StarIcon width={12} height={12} />
                      {rating}
                    </span>
                  ) : null}
                  {[formatYear(m), formatDuration(m.durationSec), m.channelTitle].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground opacity-0 transition group-hover:opacity-100 sm:grid">
                <PlayIcon width={18} height={18} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
