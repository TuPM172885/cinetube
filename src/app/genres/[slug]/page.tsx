import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildCatalogHref, normalizeListParams, SORT_OPTIONS } from "@/lib/catalog";
import { cachedGenreBySlug, cachedGenreCovers, cachedListMovies, cachedYears } from "@/lib/catalog-cache";
import CatalogFilters from "@/components/catalog/CatalogFilters";
import MovieGrid from "@/components/catalog/MovieGrid";
import MovieList from "@/components/catalog/MovieList";
import MovieImage from "@/components/catalog/MovieImage";
import Pagination from "@/components/catalog/Pagination";
import ViewToggle from "@/components/catalog/ViewToggle";
import { genreHue, parseView, withView } from "@/components/catalog/catalog-view";
import { ChevronRightIcon } from "@/components/ui/Icons";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export async function generateMetadata({ params }: PageProps<"/genres/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const genre = await cachedGenreBySlug(slug);
  if (!genre) return { title: "Không tìm thấy thể loại" };
  return {
    title: `Phim ${genre.name}`,
    description: `Tuyển tập phim ${genre.name} từ các kênh YouTube chính chủ.`,
  };
}

export default function GenrePage({ params, searchParams }: PageProps<"/genres/[slug]">) {
  return (
    <Suspense
      fallback={
        <div role="status" aria-live="polite" className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <span className="sr-only">Đang tải thể loại…</span>
          <Skeleton className="h-48 w-full rounded-3xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <CardGridSkeleton />
        </div>
      }
    >
      <GenreCatalog params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function GenreCatalog({ params, searchParams }: Pick<PageProps<"/genres/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const genre = await cachedGenreBySlug(slug);
  if (!genre) notFound();

  const raw = await searchParams;
  const view = parseView(raw.view);
  const filters = { ...normalizeListParams(raw), genre: genre.slug };
  const [result, years, covers] = await Promise.all([cachedListMovies(filters), cachedYears(), cachedGenreCovers()]);
  const basePath = `/genres/${genre.slug}`;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === filters.sort)?.label;
  const href = (overrides: Parameters<typeof buildCatalogHref>[2], v = view) =>
    withView(buildCatalogHref(basePath, { ...filters, genre: "" }, overrides), v);
  const hue = genreHue(genre.slug);
  const cover = covers[genre.slug];

  return (
    <div className="space-y-8 pb-4">
      {/* Banner: genre colour wash over the art of its most watched movie. */}
      <section
        aria-labelledby="genre-title"
        className="relative isolate overflow-hidden border-b border-line"
        style={{ backgroundColor: `hsl(${hue} 45% 14%)` }}
      >
        {cover ? (
          <MovieImage src={cover} alt="" sizes="100vw" eager className="-z-10 object-cover opacity-30" />
        ) : null}
        <div
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage: `linear-gradient(100deg, hsl(${hue} 60% 10% / 0.95) 20%, hsl(${hue} 60% 20% / 0.55) 60%, transparent), linear-gradient(to top, var(--color-background), transparent 70%)`,
          }}
        />
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav aria-label="Đường dẫn" className="text-sm text-foreground/70">
            <ol className="flex items-center gap-1">
              <li>
                <Link href="/genres" className="hover:text-accent">
                  Thể loại
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRightIcon width={14} height={14} />
              </li>
              <li aria-current="page" className="text-foreground">
                {genre.name}
              </li>
            </ol>
          </nav>
          <h1 id="genre-title" className="text-display font-extrabold text-foreground">
            Phim {genre.name}
          </h1>
          <p className="text-sm text-foreground/75">
            {result.total > 0
              ? `${result.total.toLocaleString("vi-VN")} phim · ${sortLabel}`
              : "Chưa có phim trong thể loại này"}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex justify-end">
          <ViewToggle view={view} gridHref={href({}, "grid")} listHref={href({}, "list")} />
        </div>
        <CatalogFilters
          action={basePath}
          params={{ ...filters, genre: "" }}
          genres={[]}
          years={years}
          showGenre={false}
          view={view}
        />

        {view === "list" ? (
          <MovieList movies={result.movies} emptyText="Chưa có phim nào phù hợp trong thể loại này." />
        ) : (
          <MovieGrid movies={result.movies} emptyText="Chưa có phim nào phù hợp trong thể loại này." />
        )}

        <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(page) => href({ page })} />
      </div>
    </div>
  );
}
