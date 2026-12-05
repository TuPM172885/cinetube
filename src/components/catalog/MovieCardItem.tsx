import Link from "next/link";
import type { MovieCard } from "@/lib/types";
import { formatDuration, formatRating, formatYear } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { GRID_SIZES, type CardVariant } from "@/components/catalog/card-variant";
import { cx } from "@/components/ui/cx";
import { PlayIcon, StarIcon } from "@/components/ui/Icons";

/**
 * Movie card. `variant` comes from the parent list (see listVariant) so every card in a row
 * has the same shape: "poster" = TMDB 2:3 art, "landscape" = the YouTube 16:9 frame.
 */
export default function MovieCardItem({
  movie,
  variant = movie.posterUrl ? "poster" : "landscape",
  progress,
  sizes,
  eager = false,
}: {
  movie: MovieCard;
  variant?: CardVariant;
  /** Watched fraction (0–1) for "continue watching" cards. */
  progress?: number;
  sizes?: string;
  eager?: boolean;
}) {
  const year = formatYear(movie);
  const duration = formatDuration(movie.durationSec);
  const rating = formatRating(movie.rating);
  const poster = variant === "poster" && movie.posterUrl;
  const pct = progress !== undefined ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : null;

  return (
    <article className="group relative">
      <Link href={`/movies/${movie.slug}`} className="block rounded-xl focus-visible:outline-offset-4">
        <div
          className={cx(
            "relative overflow-hidden rounded-xl bg-surface-2 shadow-card ring-1 ring-line",
            "transition duration-300 ease-cinema group-hover:-translate-y-1 group-hover:shadow-pop group-hover:ring-accent/60",
            // Touch: a quick press-in instead of hover lift.
            "group-active:scale-[0.97] group-active:duration-100",
            poster ? "aspect-[2/3]" : "aspect-video",
          )}
        >
          <MovieImage
            src={poster ? movie.posterUrl! : movie.thumbnailUrl}
            alt={`${poster ? "Áp phích" : "Ảnh"} phim ${movie.title}`}
            sizes={sizes ?? GRID_SIZES[variant]}
            eager={eager}
            className="object-cover transition-transform duration-500 ease-cinema group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-60 transition duration-300 group-hover:opacity-100" />

          <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 scale-75 place-items-center rounded-full bg-accent text-accent-foreground opacity-0 shadow-glow transition duration-300 ease-cinema group-hover:scale-100 group-hover:opacity-100 group-has-[:focus-visible]:scale-100 group-has-[:focus-visible]:opacity-100">
            <PlayIcon width={22} height={22} />
          </span>

          {rating ? (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-accent backdrop-blur">
              <StarIcon width={12} height={12} />
              {rating}
              <span className="sr-only">điểm</span>
            </span>
          ) : null}
          {duration ? (
            <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-caption font-semibold text-foreground backdrop-blur">
              {duration}
            </span>
          ) : null}
          {pct !== null ? (
            <div
              className="absolute inset-x-0 bottom-0 h-1 bg-white/20"
              role="progressbar"
              aria-label="Đã xem"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
          ) : null}
        </div>
        <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-foreground transition group-hover:text-accent-strong">
          {movie.title}
        </h3>
      </Link>
      <p className="mt-0.5 truncate text-xs text-muted">
        {[year, variant === "landscape" ? duration : null, movie.channelTitle].filter(Boolean).join(" · ")}
      </p>
    </article>
  );
}
