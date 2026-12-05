import { Suspense } from "react";
import type { Metadata } from "next";
import { buildCatalogHref, normalizeListParams, SORT_OPTIONS } from "@/lib/catalog";
import { cachedListGenres, cachedListMovies, cachedYears } from "@/lib/catalog-cache";
import CatalogFilters from "@/components/catalog/CatalogFilters";
import MovieGrid from "@/components/catalog/MovieGrid";
import MovieList from "@/components/catalog/MovieList";
import Pagination from "@/components/catalog/Pagination";
import ViewToggle from "@/components/catalog/ViewToggle";
import { parseView, withView } from "@/components/catalog/catalog-view";
import { ChipLink } from "@/components/ui/Badge";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ searchParams }: PageProps<"/movies">): Promise<Metadata> {
  const { q } = normalizeListParams(await searchParams);
  return {
    title: q ? `Tìm kiếm “${q}”` : "Kho phim",
    description: "Duyệt, tìm kiếm và lọc phim theo thể loại, năm phát hành từ các kênh YouTube chính chủ.",
    // Search result pages shouldn't be indexed.
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default function MoviesPage({ searchParams }: PageProps<"/movies">) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/movies">["searchParams"] }) {
  const raw = await searchParams;
  const params = normalizeListParams(raw);
  const view = parseView(raw.view);
  const [result, genres, years] = await Promise.all([cachedListMovies(params), cachedListGenres(true), cachedYears()]);

  const genreName = params.genre ? genres.find((g) => g.slug === params.genre)?.name : undefined;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === params.sort)?.label;
  const heading = params.q ? `Kết quả cho “${params.q}”` : genreName ? `Phim ${genreName}` : "Kho phim";
  const href = (overrides: Parameters<typeof buildCatalogHref>[2], v = view) =>
    withView(buildCatalogHref("/movies", params, overrides), v);
  const emptyText =
    params.page > result.pageCount
      ? "Trang này không có phim. Hãy quay lại trang trước."
      : params.q
        ? `Không tìm thấy phim nào khớp với “${params.q}”. Thử từ khóa khác hoặc bỏ bớt bộ lọc.`
        : "Không có phim nào khớp với bộ lọc hiện tại.";

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-title font-extrabold text-foreground">{heading}</h1>
          <p className="text-sm text-muted" aria-live="polite">
            {result.total > 0
              ? `${result.total.toLocaleString("vi-VN")} phim · ${sortLabel}${result.pageCount > 1 ? ` · Trang ${result.page}/${result.pageCount}` : ""}`
              : "Không có kết quả phù hợp"}
          </p>
        </div>
        <ViewToggle view={view} gridHref={href({}, "grid")} listHref={href({}, "list")} />
      </header>

      {genres.length > 0 ? (
        <nav aria-label="Lọc nhanh theo thể loại" className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2 pb-1">
            <li>
              <ChipLink href={href({ genre: "", page: 1 })} active={!params.genre}>
                Tất cả
              </ChipLink>
            </li>
            {genres.map((g) => (
              <li key={g.slug}>
                <ChipLink href={href({ genre: g.slug, page: 1 })} active={params.genre === g.slug}>
                  {g.name}
                  <span className="opacity-60">{g.movieCount}</span>
                </ChipLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <CatalogFilters action="/movies" params={params} genres={genres} years={years} view={view} />

      {view === "list" ? (
        <MovieList movies={result.movies} emptyText={emptyText} />
      ) : (
        <MovieGrid movies={result.movies} emptyText={emptyText} />
      )}

      <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(page) => href({ page })} />
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Đang tải danh sách phim…</span>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-full max-w-xl rounded-full" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <CardGridSkeleton />
    </div>
  );
}
