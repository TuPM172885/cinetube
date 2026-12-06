import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cachedSeriesIndex } from "@/lib/catalog-cache";
import { browseHref, browseSeries, featuredSeries, normalizeBrowseParams, BROWSE_SORTS } from "@/lib/series/browse";
import { TAG_BY_SLUG } from "@/lib/series/tags";
import SeriesRow from "@/components/series/SeriesRow";
import SeriesCard from "@/components/series/SeriesCard";
import SeriesHeroSlide from "@/components/series/SeriesHero";
import HeroCarousel from "@/components/catalog/HeroCarousel";
import HomeFilters, { CATALOG_ANCHOR } from "@/components/catalog/HomeFilters";
import Pagination from "@/components/catalog/Pagination";
import MovieRow from "@/components/catalog/MovieRow";
import EmptyState from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { CardGridSkeleton, RowSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { getContinueWatching } from "@/lib/user";
import { listFollowedSeries } from "@/lib/series/follow";
import { progressRatio } from "@/lib/format";

/** Clock for "new this week" (call after connection(), so prerendering never reads it). */
const requestTime = () => Date.now();

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const p = normalizeBrowseParams(await searchParams);
  const filtered = p.q || p.format || p.tags.length || p.len || p.page > 1;
  const tagNames = p.tags.map((s) => TAG_BY_SLUG.get(s)!.name);
  return {
    title: p.q ? `Tìm kiếm “${p.q}”` : tagNames.length ? `Phim ${tagNames.join(", ")}` : undefined,
    // One canonical home; filtered/search views are not separate pages for search engines.
    alternates: { canonical: "/" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-10 pb-8">
      <h1 className="sr-only">CineTube — Phim hoạt hình AI nhiều tập, xem miễn phí từ YouTube</h1>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Suspense fallback={null}>
        <ContinueWatchingRow />
      </Suspense>
      <Suspense fallback={null}>
        <FollowedSeriesRow />
      </Suspense>

      <section id={CATALOG_ANCHOR.slice(1)} aria-labelledby="catalog-title" className="mx-auto w-full max-w-7xl scroll-mt-20 space-y-5 px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<CatalogSkeleton />}>
          <Catalog searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

async function Hero() {
  const all = await cachedSeriesIndex();
  // The index is cached; read the clock only for the real request (not during prerendering).
  await connection();
  const slides = featuredSeries(all, requestTime());
  if (slides.length === 0) return <div className="h-20" aria-hidden="true" />;
  return (
    <HeroCarousel
      labels={slides.map((s) => s.title)}
      slides={slides.map((s, i) => (
        <SeriesHeroSlide key={s.id} series={s} eager={i === 0} />
      ))}
    />
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = normalizeBrowseParams(await searchParams);
  const all = await cachedSeriesIndex();
  await connection();
  if (all.length === 0) {
    return (
      <EmptyState title="Kho phim đang trống" action={<ButtonLink href="/admin/series/review">Duyệt tập phim</ButtonLink>}>
        <p>Chưa có bộ phim nào được duyệt.</p>
        <p className="mt-1">Quản trị viên hãy thêm nguồn tại /admin/sources, đồng bộ rồi duyệt tập ở /admin/series/review.</p>
      </EmptyState>
    );
  }
  const result = browseSeries(all, params, requestTime());
  const sortLabel = BROWSE_SORTS.find((s) => s.value === params.sort)!.label;
  const heading = params.q ? `Kết quả cho “${params.q}”` : "Tất cả phim";

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="catalog-title" className="text-title font-extrabold text-foreground">
          {heading}
        </h2>
        <p className="text-sm text-muted" aria-live="polite">
          {result.total > 0
            ? `${result.total.toLocaleString("vi-VN")} bộ · ${sortLabel}${result.pageCount > 1 ? ` · Trang ${result.page}/${result.pageCount}` : ""}`
            : "Không có kết quả phù hợp"}
        </p>
      </header>

      <HomeFilters params={params} result={result} />

      {result.items.length === 0 ? (
        <EmptyState title="Không có phim nào khớp">
          {params.page > result.pageCount ? "Trang này không có phim. Hãy quay lại trang trước." : "Thử bỏ bớt nhãn hoặc đổi từ khóa."}
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {result.items.map((s) => (
            <li key={s.id}>
              <SeriesCard series={s} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" />
            </li>
          ))}
        </ul>
      )}

      <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(page) => browseHref(params, { page }, CATALOG_ANCHOR)} />
    </>
  );
}

/** Series the user follows, those with new episodes first. Per-user, like ContinueWatchingRow. */
async function FollowedSeriesRow() {
  const user = await getCurrentUser();
  if (!user) return null;
  const series = await listFollowedSeries(user.id);
  return <SeriesRow id="following" title="Bộ bạn đang theo dõi" series={series} href="/me/following" />;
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

function HeroSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mx-auto flex min-h-[52svh] max-w-7xl flex-col justify-end gap-4 px-4 pb-14 sm:px-6 lg:px-8">
      <span className="sr-only">Đang tải trang chủ…</span>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-12 w-2/3 max-w-xl" />
      <Skeleton className="h-4 w-1/2 max-w-md" />
      <Skeleton className="h-12 w-40 rounded-full" />
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Đang tải danh sách phim…</span>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-52 w-full rounded-2xl" />
      <CardGridSkeleton />
      <RowSkeleton />
    </div>
  );
}
