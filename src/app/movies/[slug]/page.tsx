import { cache, Suspense } from "react";
import { preconnect } from "react-dom";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { MovieDetail } from "@/lib/catalog";
import { cachedEpisodeContext, cachedMovieBySlug, cachedRelatedMovies } from "@/lib/catalog-cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getProgressMap, getResumePosition, isInWatchlist } from "@/lib/user";
import { episodeLabel } from "@/lib/series/group";
import EpisodeRail from "@/components/series/EpisodeRail";
import EpisodeStrip from "@/components/series/EpisodeStrip";
import {
  formatDate,
  formatDuration,
  formatRating,
  formatTimestamp,
  formatViews,
  formatYear,
  truncate,
} from "@/lib/format";
import type { MovieCard } from "@/lib/types";
import YouTubePlayer from "@/components/player/YouTubePlayer";
import { AutoDimButton, ShareButton, TheaterButton, TheaterFrame, WatchProvider } from "@/components/player/WatchStage";
import WatchlistButton from "@/components/user/WatchlistButton";
import MovieGrid from "@/components/catalog/MovieGrid";
import MovieImage from "@/components/catalog/MovieImage";
import { ChipLink } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ExternalLinkIcon, PlayIcon, StarIcon } from "@/components/ui/Icons";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ params }: PageProps<"/movies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const movie = await cachedMovieBySlug(slug);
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
  // Warm up the connections the player needs (API script on youtube.com, iframe on the nocookie host)
  // while the page data loads: the player is the first thing a phone user waits for.
  preconnect("https://www.youtube.com");
  preconnect("https://www.youtube-nocookie.com");
  const { slug } = await params;
  const movie = await cachedMovieBySlug(slug);
  if (!movie) notFound();

  const [user, episode] = await Promise.all([getCurrentUser(), cachedEpisodeContext(movie.id, movie.seriesId)]);
  const [startAt, inList, progress] = user
    ? await Promise.all([
        getResumePosition(user.id, movie.id),
        isInWatchlist(user.id, movie.id),
        episode ? getProgressMap(user.id, episode.series.grouped.playOrder.map((v) => v.id)) : {},
      ])
    : [0, false, {}];
  const next = episode?.nav.next
    ? { href: `/movies/${episode.nav.next.slug}`, label: episodeLabel(episode.nav.next), thumbnailUrl: episode.nav.next.thumbnailUrl }
    : null;
  const channelUrl = `https://www.youtube.com/channel/${encodeURIComponent(movie.channelId)}`;

  const rating = formatRating(movie.rating);
  const meta = [formatYear(movie), formatDuration(movie.durationSec), formatViews(movie.viewCount), movie.country].filter(
    Boolean,
  );
  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(movie.youtubeId)}`;
  const synopsis = movie.aiSummary || movie.overview;

  return (
    <WatchProvider>
      <div className="relative isolate">
        {/* Soft, blurred copy of the movie art behind the player area. Tiny (320px), but it is the
            largest image Chrome sees (the player is an iframe), so it is the LCP: load it eagerly. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] overflow-hidden">
          <MovieImage
            src={movie.backdropUrl || movie.thumbnailUrl}
            alt=""
            sizes="320px"
            eager
            className="scale-110 object-cover opacity-25 blur-3xl brightness-75 saturate-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
        </div>

        <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
          <article aria-labelledby="movie-title" className="space-y-6">
            <TheaterFrame>
              <YouTubePlayer
                key={movie.id}
                youtubeId={movie.youtubeId}
                movieId={movie.id}
                startAt={startAt}
                loggedIn={Boolean(user)}
                next={next}
              />
              {startAt > 0 ? (
                <p className="mt-2 px-4 text-xs text-muted sm:px-0">Tiếp tục xem từ {formatTimestamp(startAt)}.</p>
              ) : null}
            </TheaterFrame>

            {episode ? <EpisodeStrip ctx={episode} progress={progress} /> : null}

            <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <div className="min-w-0 space-y-5">
                <div className="space-y-3">
                  <h1 id="movie-title" className="scroll-mt-24 text-title font-extrabold text-foreground">
                    {movie.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/70">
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
                          <ChipLink href={`/genres/${g.slug}`}>{g.name}</ChipLink>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="scrollbar-none -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                  <WatchlistButton movieId={movie.id} initialInList={inList} loggedIn={Boolean(user)} />
                  <ShareButton title={movie.title} />
                  <TheaterButton />
                  <AutoDimButton />
                </div>

                <p className="text-sm text-muted">
                  Nguồn:{" "}
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-white/30 underline-offset-2 hover:text-accent hover:decoration-accent"
                  >
                    {movie.channelTitle} trên YouTube
                    <ExternalLinkIcon width={14} height={14} />
                    <span className="sr-only">(mở thẻ mới)</span>
                  </a>
                  {movie.publishedAt ? <> · Đăng ngày {formatDate(movie.publishedAt)}</> : null}
                  {episode ? (
                    <>
                      {" · "}
                      <a
                        href={`${channelUrl}?sub_confirmation=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-accent underline-offset-2 hover:underline"
                      >
                        Đăng ký kênh {movie.channelTitle}
                        <span className="sr-only">(mở thẻ mới)</span>
                      </a>
                    </>
                  ) : null}
                </p>
                {episode ? (
                  <p className="text-xs text-muted">
                    Video thuộc quyền sở hữu của kênh đăng tải, CineTube chỉ nhúng trình phát YouTube. Chủ sở hữu nội dung cần gỡ
                    video vui lòng xem{" "}
                    <Link href="/ban-quyen" className="underline underline-offset-2 hover:text-accent">
                      chính sách bản quyền
                    </Link>
                    .
                  </p>
                ) : null}

                <MovieDescription movie={movie} synopsis={synopsis} />
              </div>

              {episode ? (
                <aside aria-label="Danh sách tập" className="hidden lg:block">
                  <EpisodeRail ctx={episode} progress={progress} />
                </aside>
              ) : (
                <aside aria-label="Phim tiếp theo" className="space-y-4">
                  <Suspense fallback={<Skeleton className="aspect-video w-full rounded-xl" />}>
                    <UpNext movie={movie} />
                  </Suspense>
                </aside>
              )}
            </div>

            <script
              type="application/ld+json"
              // JSON.stringify does not escape "<": replace it so a title like "</script>" cannot break out.
              dangerouslySetInnerHTML={{ __html: JSON.stringify(movieJsonLd(movie)).replace(/</g, "\\u003c") }}
            />
          </article>

          {episode ? null : (
            <section aria-labelledby="related-title" className="space-y-4">
              <h2 id="related-title" className="text-xl font-bold text-foreground">
                Có thể bạn cũng thích
              </h2>
              <Suspense fallback={<CardGridSkeleton count={4} />}>
                <RelatedMovies movie={movie} />
              </Suspense>
            </section>
          )}
        </div>
      </div>
    </WatchProvider>
  );
}

const SIDEBAR_COUNT = 5;

/** One related-movies query per request, shared by the sidebar and the grid (same movie object). */
const relatedFor = cache((movie: MovieDetail) =>
  cachedRelatedMovies(
    movie.id,
    movie.channelId,
    movie.genres.map((g) => g.id),
    12,
  ),
);

/** "Up next": the best related movie as a big card, then a short compact list. */
async function UpNext({ movie }: { movie: MovieDetail }) {
  const related = await relatedFor(movie);
  const [next, ...rest] = related;
  if (!next) return null;
  return (
    <>
      <div className="space-y-2.5">
        <h2 className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Phim tiếp theo</h2>
        <Link href={`/movies/${next.slug}`} className="group block rounded-xl">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-surface-2 shadow-card ring-1 ring-line transition group-hover:ring-accent/60">
            <MovieImage
              src={next.thumbnailUrl}
              alt=""
              sizes="(min-width: 1024px) 320px, 100vw"
              className="object-cover transition-transform duration-500 ease-cinema group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-accent text-accent-foreground shadow-glow transition group-hover:scale-110">
              <PlayIcon width={18} height={18} />
            </span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm font-semibold text-foreground group-hover:text-accent-strong">{next.title}</p>
          <p className="text-xs text-muted">{[formatYear(next), formatDuration(next.durationSec)].filter(Boolean).join(" · ")}</p>
        </Link>
      </div>
      {rest.length > 0 ? (
        <ul className="space-y-3">
          {rest.slice(0, SIDEBAR_COUNT).map((m) => (
            <li key={m.id}>
              <CompactMovie movie={m} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function CompactMovie({ movie }: { movie: MovieCard }) {
  return (
    <Link href={`/movies/${movie.slug}`} className="group flex gap-3 rounded-xl p-1 transition hover:bg-white/5 active:bg-white/10">
      <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
        <MovieImage src={movie.thumbnailUrl} alt="" sizes="128px" className="object-cover" />
        <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-caption font-semibold text-foreground">
          {formatDuration(movie.durationSec)}
        </span>
      </div>
      <div className="min-w-0 py-0.5">
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-accent-strong">
          {movie.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">{[formatYear(movie), movie.channelTitle].filter(Boolean).join(" · ")}</p>
      </div>
    </Link>
  );
}

function MovieDescription({ movie, synopsis }: { movie: MovieDetail; synopsis: string | null }) {
  const original = movie.description.trim();
  if (!synopsis && !original) return null;
  return (
    <Card className="space-y-4">
      {synopsis ? (
        <div className="space-y-1.5">
          <h2 className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Nội dung</h2>
          <p className="prose-read whitespace-pre-line">{synopsis}</p>
        </div>
      ) : null}
      {original ? (
        <details className="group" open={!synopsis}>
          <summary className="cursor-pointer text-sm font-semibold text-foreground/80 hover:text-foreground">
            Mô tả gốc từ YouTube
          </summary>
          <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted">
            {original.length > 4000 ? `${original.slice(0, 4000)}…` : original}
          </p>
        </details>
      ) : null}
    </Card>
  );
}

/** Related movies after the ones already listed in the sidebar (same memoized query order). */
async function RelatedMovies({ movie }: { movie: MovieDetail }) {
  const related = await relatedFor(movie);
  const more = related.slice(1 + SIDEBAR_COUNT);
  return <MovieGrid movies={more.length > 0 ? more : related} emptyText="Chưa có phim liên quan." />;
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
