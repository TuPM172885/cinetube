import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMovieBySlug, getRelatedMovies, type MovieDetail } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { getResumePosition, isInWatchlist } from "@/lib/user";
import {
  formatDate,
  formatDuration,
  formatRating,
  formatTimestamp,
  formatViews,
  formatYear,
  truncate,
} from "@/lib/format";
import YouTubePlayer from "@/components/player/YouTubePlayer";
import WatchlistButton from "@/components/user/WatchlistButton";
import MovieGrid from "@/components/catalog/MovieGrid";
import { ExternalLinkIcon, StarIcon } from "@/components/ui/Icons";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ params }: PageProps<"/movies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie) return { title: "Không tìm thấy phim" };

  const description =
    truncate(movie.aiSummary || movie.overview || movie.description, 160) ||
    `Xem phim ${movie.title} miễn phí từ kênh ${movie.channelTitle} trên YouTube.`;
  const image = movie.backdropUrl || movie.thumbnailUrl;
  return {
    title: movie.title,
    description,
    alternates: { canonical: `/movies/${movie.slug}` },
    openGraph: {
      type: "video.movie",
      title: movie.title,
      description,
      images: image ? [{ url: image, alt: movie.title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: movie.title, description, images: image ? [image] : undefined },
  };
}

export default function WatchPage({ params }: PageProps<"/movies/[slug]">) {
  return (
    <Suspense fallback={<WatchSkeleton />}>
      <Watch params={params} />
    </Suspense>
  );
}

async function Watch({ params }: { params: PageProps<"/movies/[slug]">["params"] }) {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie) notFound();

  const user = await getCurrentUser();
  const [startAt, inList] = user
    ? await Promise.all([getResumePosition(user.id, movie.id), isInWatchlist(user.id, movie.id)])
    : [0, false];

  const rating = formatRating(movie.rating);
  const meta = [formatYear(movie), formatDuration(movie.durationSec), formatViews(movie.viewCount), movie.country].filter(
    Boolean,
  );
  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(movie.youtubeId)}`;
  const synopsis = movie.aiSummary || movie.overview;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
      <article aria-labelledby="movie-title" className="space-y-6">
        <section aria-label="Trình phát video" className="mx-auto max-w-6xl">
          <YouTubePlayer
            key={movie.id}
            youtubeId={movie.youtubeId}
            movieId={movie.id}
            startAt={startAt}
            loggedIn={Boolean(user)}
          />
          {startAt > 0 ? (
            <p className="mt-2 text-xs text-muted">Tiếp tục xem từ {formatTimestamp(startAt)}.</p>
          ) : null}
        </section>

        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-3">
            <h1 id="movie-title" className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              {movie.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/70">
              {rating ? (
                <span className="inline-flex items-center gap-1 font-semibold text-accent">
                  <StarIcon width={14} height={14} />
                  {rating}
                  <span className="sr-only">điểm trên 10</span>
                </span>
              ) : null}
              {meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            {movie.genres.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Thể loại">
                {movie.genres.map((g) => (
                  <li key={g.id}>
                    <Link
                      href={`/genres/${g.slug}`}
                      className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 hover:border-accent hover:text-accent"
                    >
                      {g.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-sm text-muted">
              Nguồn:{" "}
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-white underline decoration-white/30 underline-offset-2 hover:text-accent hover:decoration-accent"
              >
                {movie.channelTitle} trên YouTube
                <ExternalLinkIcon width={14} height={14} />
                <span className="sr-only">(mở thẻ mới)</span>
              </a>
              {movie.publishedAt ? <> · Đăng ngày {formatDate(movie.publishedAt)}</> : null}
            </p>
          </div>
          <div className="flex items-start gap-3">
            <WatchlistButton movieId={movie.id} initialInList={inList} loggedIn={Boolean(user)} />
          </div>
        </div>

        <MovieDescription movie={movie} synopsis={synopsis} />
        <script
          type="application/ld+json"
          // JSON.stringify does not escape "<": replace it so a title like "</script>" cannot break out.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(movieJsonLd(movie)).replace(/</g, "\\u003c") }}
        />
      </article>

      <section aria-labelledby="related-title" className="space-y-4">
        <h2 id="related-title" className="text-xl font-bold text-white">
          Có thể bạn cũng thích
        </h2>
        <Suspense fallback={<CardGridSkeleton count={6} />}>
          <RelatedMovies movie={movie} />
        </Suspense>
      </section>
    </div>
  );
}

function MovieDescription({ movie, synopsis }: { movie: MovieDetail; synopsis: string | null }) {
  const original = movie.description.trim();
  if (!synopsis && !original) return null;
  return (
    <div className="mx-auto max-w-6xl space-y-4 rounded-2xl border border-white/10 bg-surface/60 p-5">
      {synopsis ? (
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">Nội dung</h2>
          <p className="whitespace-pre-line leading-relaxed text-white/85">{synopsis}</p>
        </div>
      ) : null}
      {original ? (
        <details className="group" open={!synopsis}>
          <summary className="cursor-pointer text-sm font-semibold text-white/80 hover:text-white">
            Mô tả gốc từ YouTube
          </summary>
          <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted">
            {original.length > 4000 ? `${original.slice(0, 4000)}…` : original}
          </p>
        </details>
      ) : null}
    </div>
  );
}

async function RelatedMovies({ movie }: { movie: MovieDetail }) {
  const related = await getRelatedMovies(movie, 12);
  return <MovieGrid movies={related} emptyText="Chưa có phim liên quan." />;
}

function WatchSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <span className="sr-only">Đang tải phim…</span>
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="aspect-video w-full rounded-xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}

/** schema.org VideoObject so search engines can show the movie as a video result. */
function movieJsonLd(movie: MovieDetail) {
  const s = movie.durationSec;
  const iso = `PT${Math.floor(s / 3600)}H${Math.floor((s % 3600) / 60)}M${s % 60}S`;
  const id = encodeURIComponent(movie.youtubeId);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: movie.title,
    description: truncate(movie.aiSummary || movie.overview || movie.description, 300) || movie.title,
    thumbnailUrl: [movie.posterUrl, movie.backdropUrl, movie.thumbnailUrl].filter(Boolean),
    uploadDate: movie.publishedAt.toISOString(),
    duration: iso,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    contentUrl: `https://www.youtube.com/watch?v=${id}`,
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: { "@type": "WatchAction" },
      userInteractionCount: movie.viewCount,
    },
    ...(movie.genres.length ? { genre: movie.genres.map((g) => g.name) } : {}),
  };
}
