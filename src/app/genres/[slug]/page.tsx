import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildCatalogHref, getGenreBySlug, listMovies, listYears, normalizeListParams, SORT_OPTIONS } from "@/lib/catalog";
import CatalogFilters from "@/components/catalog/CatalogFilters";
import MovieGrid from "@/components/catalog/MovieGrid";
import Pagination from "@/components/catalog/Pagination";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ params }: PageProps<"/genres/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const genre = await getGenreBySlug(slug);
  if (!genre) return { title: "Không tìm thấy thể loại" };
  return {
    title: `Phim ${genre.name}`,
    description: `Tuyển tập phim ${genre.name} từ các kênh YouTube chính chủ.`,
  };
}

export default function GenrePage({ params, searchParams }: PageProps<"/genres/[slug]">) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div role="status" aria-live="polite" className="space-y-6">
            <span className="sr-only">Đang tải thể loại…</span>
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-20 w-full rounded-2xl" />
            <CardGridSkeleton />
          </div>
        }
      >
        <GenreCatalog params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function GenreCatalog({ params, searchParams }: Pick<PageProps<"/genres/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const genre = await getGenreBySlug(slug);
  if (!genre) notFound();

  const filters = { ...normalizeListParams(await searchParams), genre: genre.slug };
  const [result, years] = await Promise.all([listMovies(filters), listYears()]);
  const basePath = `/genres/${genre.slug}`;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === filters.sort)?.label;

  return (
    <>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/genres" className="hover:text-accent">
              Thể loại
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-white/80">
            {genre.name}
          </li>
        </ol>
      </nav>
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Phim {genre.name}</h1>
        <p className="text-sm text-muted">
          {result.total > 0 ? `${result.total.toLocaleString("vi-VN")} phim · ${sortLabel}` : "Chưa có phim trong thể loại này"}
        </p>
      </header>

      <CatalogFilters
        action={basePath}
        params={{ ...filters, genre: "" }}
        genres={[]}
        years={years}
        showGenre={false}
      />

      <MovieGrid movies={result.movies} emptyText="Chưa có phim nào phù hợp trong thể loại này." />

      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(page) => buildCatalogHref(basePath, { ...filters, genre: "" }, { page })}
      />
    </>
  );
}
