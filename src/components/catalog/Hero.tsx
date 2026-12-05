import Link from "next/link";
import type { FeaturedMovie } from "@/lib/catalog";
import { formatDuration, formatRating, formatViews, formatYear, truncate } from "@/lib/format";
import MovieImage from "@/components/catalog/MovieImage";
import { ButtonLink } from "@/components/ui/Button";
import { chipClasses } from "@/components/ui/Badge";
import { InfoIcon, PlayIcon, StarIcon } from "@/components/ui/Icons";

/** One full-bleed hero slide (server-rendered; HeroCarousel handles visibility). */
export default function HeroSlide({ movie, eager = false }: { movie: FeaturedMovie; eager?: boolean }) {
  const blurb = truncate(movie.aiSummary || movie.overview || movie.description, 240);
  const rating = formatRating(movie.rating);
  const meta = [formatYear(movie), formatDuration(movie.durationSec), formatViews(movie.viewCount)].filter(Boolean);

  return (
    <div className="relative isolate">
      <div className="absolute inset-0 -z-10">
        <MovieImage
          src={movie.backdropUrl || movie.thumbnailUrl}
          alt=""
          sizes="100vw"
          eager={eager}
          className="object-cover object-[center_30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/75 to-background/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/50" />
      </div>

      <div className="mx-auto flex min-h-[78svh] max-w-7xl flex-col justify-end gap-4 px-4 pb-20 pt-32 sm:px-6 md:min-h-[82vh] lg:px-8">
        <p className="text-caption font-semibold uppercase tracking-[0.25em] text-accent">Phim nổi bật</p>
        <h2 className="max-w-3xl text-display font-extrabold text-foreground drop-shadow-lg">{movie.title}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-foreground/80">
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
            <Link key={g.slug} href={`/genres/${g.slug}`} className={chipClasses(false, "h-7 bg-black/30 backdrop-blur")}>
              {g.name}
            </Link>
          ))}
        </div>
        {blurb ? <p className="max-w-2xl text-sm leading-relaxed text-foreground/80 sm:text-base">{blurb}</p> : null}
        <div className="mt-2 flex flex-wrap gap-3">
          <ButtonLink href={`/movies/${movie.slug}`} size="lg" icon={<PlayIcon width={18} height={18} />}>
            Xem ngay
          </ButtonLink>
          <ButtonLink href={`/movies/${movie.slug}#movie-title`} size="lg" variant="outline" icon={<InfoIcon width={18} height={18} />}>
            Chi tiết
          </ButtonLink>
        </div>
        <p className="text-xs text-foreground/50">Nguồn: {movie.channelTitle} trên YouTube</p>
      </div>
    </div>
  );
}
