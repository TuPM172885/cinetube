import { Suspense } from "react";
import type { Metadata } from "next";
import { buildCatalogHref, listGenres, listMovies, listYears, normalizeListParams, SORT_OPTIONS } from "@/lib/catalog";
import CatalogFilters from "@/components/catalog/CatalogFilters";
import MovieGrid from "@/components/catalog/MovieGrid";
import Pagination from "@/components/catalog/Pagination";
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
  const params = normalizeListParams(await searchParams);
  const [result, genres, years] = await Promise.all([listMovies(params), listGenres({ nonEmptyOnly: true }), listYears()]);

  const genreName = params.genre ? genres.find((g) => g.slug === params.genre)?.name : undefined;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === params.sort)?.label;
  const heading = params.q ? `Kết quả cho “${params.q}”` : genreName ? `Phim ${genreName}` : "Kho phim";

  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{heading}</h1>
        <p className="text-sm text-muted" aria-live="polite">
          {result.total > 0
            ? `${result.total.toLocaleString("vi-VN")} phim · ${sortLabel}${result.pageCount > 1 ? ` · Trang ${result.page}/${result.pageCount}` : ""}`
            : "Không có kết quả phù hợp"}
        </p>
      </header>

      <CatalogFilters action="/movies" params={params} genres={genres} years={years} />

      <MovieGrid
        movies={result.movies}
        emptyText={
          params.page > result.pageCount
            ? "Trang này không có phim. Hãy quay lại trang trước."
            : params.q
              ? `Không tìm thấy phim nào khớp với “${params.q}”. Thử từ khóa khác hoặc bỏ bớt bộ lọc.`
              : "Không có phim nào khớp với bộ lọc hiện tại."
        }
      />

      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(page) => buildCatalogHref("/movies", params, { page })}
      />
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Đang tải danh sách phim…</span>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <CardGridSkeleton />
    </div>
  );
}
