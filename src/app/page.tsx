import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getHomeSections } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { getContinueWatching } from "@/lib/user";
import { progressRatio } from "@/lib/format";
import Hero from "@/components/catalog/Hero";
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
  const sections = await getHomeSections();

  if (sections.totalMovies === 0) {
    return (
      <div className="px-4 py-20">
        <h1 className="sr-only">CineTube</h1>
        <EmptyState
          title="Kho phim đang trống"
          action={
            <Link
              href="/admin/sources"
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-black transition hover:bg-accent-strong"
            >
              Thêm nguồn phim
            </Link>
          }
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
    <div className="space-y-10 pb-8">
      {sections.featured ? <Hero movie={sections.featured} /> : <h1 className="sr-only">CineTube</h1>}

      <Suspense fallback={null}>
        <ContinueWatchingRow />
      </Suspense>

      <MovieRow id="latest" title="Mới cập nhật" movies={sections.latest} href="/movies?sort=new" />
      <MovieRow id="popular" title="Xem nhiều" movies={sections.popular} href="/movies?sort=popular" />
      {sections.byGenre.map(({ genre, movies }) => (
        <MovieRow key={genre.slug} id={`genre-${genre.slug}`} title={genre.name} movies={movies} href={`/genres/${genre.slug}`} />
      ))}
    </div>
  );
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
