import Link from "next/link";
import type { FeaturedMovie } from "@/lib/catalog";
import { formatDuration, formatRating, formatViews, formatYear, truncate } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { PlayIcon, StarIcon } from "@/components/ui/Icons";

/** Full-bleed banner for the featured movie on the home page. */
export default function Hero({ movie }: { movie: FeaturedMovie }) {
  const blurb = truncate(movie.aiSummary || movie.overview || movie.description, 260);
  const rating = formatRating(movie.rating);
  const meta = [formatYear(movie), formatDuration(movie.durationSec), formatViews(movie.viewCount)].filter(Boolean);

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <MovieImage
          src={movie.backdropUrl || movie.thumbnailUrl}
          alt=""
          sizes="100vw"
          eager
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/40" />
      </div>

      <div className="mx-auto flex min-h-[60vh] max-w-7xl flex-col justify-end gap-4 px-4 pb-12 pt-24 sm:px-6 md:min-h-[70vh] lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Phim nổi bật</p>
        <h1 id="hero-title" className="max-w-3xl text-3xl font-extrabold leading-tight text-white drop-shadow sm:text-5xl">
          {movie.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
          {rating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-accent">
              <StarIcon width={14} height={14} />
              {rating}
            </span>
          ) : null}
          {meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
          {movie.genres.slice(0, 3).map((g) => (
            <Link
              key={g.slug}
              href={`/genres/${g.slug}`}
              className="rounded-full border border-white/20 px-2.5 py-0.5 text-xs hover:border-accent hover:text-accent"
            >
              {g.name}
            </Link>
          ))}
        </div>
        {blurb ? <p className="max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">{blurb}</p> : null}
        <div className="mt-2 flex flex-wrap gap-3">
          <Link
            href={`/movies/${movie.slug}`}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-black shadow-lg shadow-accent/20 transition hover:bg-accent-strong"
          >
            <PlayIcon width={18} height={18} />
            Xem ngay
          </Link>
          <Link
            href="/movies"
            className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
          >
            Khám phá kho phim
          </Link>
        </div>
        <p className="text-xs text-white/50">Nguồn: {movie.channelTitle} trên YouTube</p>
      </div>
    </section>
  );
}
