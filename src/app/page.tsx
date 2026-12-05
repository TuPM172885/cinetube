import { Suspense } from "react";
import { connection } from "next/server";
import { getHomeSections } from "@/lib/catalog";
import { listSeries } from "@/lib/series/catalog";
import SeriesRow from "@/components/series/SeriesRow";
import { getCurrentUser } from "@/lib/auth/session";
import { getContinueWatching } from "@/lib/user";
import { listFollowedSeries } from "@/lib/series/follow";
import { progressRatio } from "@/lib/format";
import HeroSlide from "@/components/catalog/Hero";
import HeroCarousel from "@/components/catalog/HeroCarousel";
import { ButtonLink } from "@/components/ui/Button";
import MovieRow from "@/components/catalog/MovieRow";
import EmptyState from "@/components/ui/EmptyState";
import { RowSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  // Catalog data changes with every sync/admin action: always read it at request time.
  await connection();
  const [sections, series] = await Promise.all([getHomeSections(), listSeries({ pageSize: 18 })]);

  if (sections.totalMovies === 0 && series.total === 0) {
    return (
      <div className="px-4 py-20">
        <h1 className="sr-only">CineTube</h1>
        <EmptyState
          title="Kho phim đang trống"
          action={<ButtonLink href="/admin/sources">Thêm nguồn phim</ButtonLink>}
        >
          <p>Chưa có bộ phim nào được đồng bộ.</p>
          <p className="mt-1">
            Quản trị viên hãy thêm kênh hoặc playlist YouTube chính chủ tại <code className="text-accent">/admin/sources</code>{" "}
            rồi bấm “Đồng bộ ngay” (hoặc chạy <code className="text-accent">npm run db:seed</code> để dùng dữ liệu demo).
          </p>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-8">
      <h1 className="sr-only">CineTube — Xem phim hợp pháp từ YouTube</h1>
      {sections.featuredList.length > 0 ? (
        <HeroCarousel
          labels={sections.featuredList.map((m) => m.title)}
          slides={sections.featuredList.map((m, i) => (
            <HeroSlide key={m.id} movie={m} eager={i === 0} />
          ))}
        />
      ) : null}

      <Suspense fallback={null}>
        <ContinueWatchingRow />
      </Suspense>

      <Suspense fallback={null}>
        <FollowedSeriesRow />
      </Suspense>

      <SeriesRow id="ai-series" title="Phim AI mới ra tập" series={series.series} href="/series" />

      <MovieRow id="popular" title="Top 10 xem nhiều" movies={sections.popular} href="/movies?sort=popular" ranked />
      <MovieRow id="latest" title="Mới cập nhật" movies={sections.latest} href="/movies?sort=new" />
      {sections.byGenre.map(({ genre, movies }) => (
        <MovieRow key={genre.slug} id={`genre-${genre.slug}`} title={genre.name} movies={movies} href={`/genres/${genre.slug}`} />
      ))}
    </div>
  );
}

/** Series the user follows, those with new episodes first. Per-user, like ContinueWatchingRow. */
async function FollowedSeriesRow() {
  const user = await getCurrentUser();
  if (!user) return null;
  const series = await listFollowedSeries(user.id);
  return <SeriesRow id="following" title="Bộ bạn đang theo dõi" series={series} />;
}

/** Per-user row; reads the session, so it streams in behind its own boundary. */
async function ContinueWatchingRow() {
  const user = await getCurrentUser();
  if (!user) return null;
  const items = await getContinueWatching(user.id);
  if (items.length === 0) return null;
  const progress = Object.fromEntries(items.map((m) => [m.id, progressRatio(m.positionSec, m.progressDurationSec)]));
  return <MovieRow id="continue" title={`Xem tiếp, ${user.name}`} movies={items} href="/me/history" progress={progress} />;
}

function HomeSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-10 pb-8">
      <span className="sr-only">Đang tải trang chủ…</span>
      <div className="mx-auto flex min-h-[60vh] max-w-7xl flex-col justify-end gap-4 px-4 pb-12 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-12 w-2/3 max-w-xl" />
        <Skeleton className="h-4 w-1/2 max-w-md" />
        <Skeleton className="h-16 w-full max-w-2xl" />
        <Skeleton className="h-12 w-40 rounded-full" />
      </div>
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        <RowSkeleton />
        <RowSkeleton />
      </div>
    </div>
  );
}
