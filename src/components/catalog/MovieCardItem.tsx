import Link from "next/link";
import type { MovieCard } from "@/lib/types";
import { formatDuration, formatRating, formatYear } from "@/lib/format";
import { PosterArt } from "@/components/catalog/MovieImage";
import { PlayIcon, StarIcon } from "@/components/ui/Icons";

export default function MovieCardItem({
  movie,
  progress,
  sizes = "(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw",
  eager = false,
}: {
  movie: MovieCard;
  /** Watched fraction (0–1) for "continue watching" cards. */
  progress?: number;
  sizes?: string;
  eager?: boolean;
}) {
  const year = formatYear(movie);
  const duration = formatDuration(movie.durationSec);
  const rating = formatRating(movie.rating);

  return (
    <article className="group relative">
      <Link href={`/movies/${movie.slug}`} className="block rounded-xl focus-visible:outline-offset-4">
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface ring-1 ring-white/10 transition group-hover:ring-accent/60">
          <PosterArt
            posterUrl={movie.posterUrl}
            thumbnailUrl={movie.thumbnailUrl}
            title={movie.title}
            sizes={sizes}
            eager={eager}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-70 transition group-hover:opacity-100" />
          <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-accent text-black opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100">
            <PlayIcon width={22} height={22} />
          </span>
          {rating ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-accent backdrop-blur">
              <StarIcon width={12} height={12} />
              {rating}
            </span>
          ) : null}
          {duration ? (
            <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur">
              {duration}
            </span>
          ) : null}
          {progress !== undefined ? (
            <div
              className="absolute inset-x-0 bottom-0 h-1 bg-white/20"
              role="progressbar"
              aria-label="Đã xem"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <div className="h-full bg-accent" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          ) : null}
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-white group-hover:text-accent-strong">
          {movie.title}
        </h3>
      </Link>
      <p className="mt-0.5 truncate text-xs text-muted">
        {[year, movie.channelTitle].filter(Boolean).join(" · ")}
      </p>
    </article>
  );
}
