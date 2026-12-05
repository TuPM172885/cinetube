import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { listGenreCovers, listGenres } from "@/lib/catalog";
import MovieImage from "@/components/catalog/MovieImage";
import { genreHue } from "@/components/catalog/catalog-view";
import EmptyState from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Thể loại",
  description: "Duyệt phim theo thể loại.",
};

export default function GenresPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-1">
        <h1 className="text-title font-extrabold text-foreground">Thể loại</h1>
        <p className="text-sm text-muted">Chọn một thể loại để xem các phim thuộc thể loại đó.</p>
      </header>
      <Suspense
        fallback={
          <div role="status" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            <span className="sr-only">Đang tải thể loại…</span>
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="aspect-[16/10] rounded-2xl" />
            ))}
          </div>
        }
      >
        <GenreList />
      </Suspense>
    </div>
  );
}

async function GenreList() {
  await connection();
  const [genres, covers] = await Promise.all([listGenres(), listGenreCovers()]);
  if (genres.length === 0) {
    return <EmptyState title="Chưa có thể loại nào" />;
  }
  // Genres with movies first (by size), empty ones last.
  const sorted = [...genres].sort((a, b) => Number(b.movieCount > 0) - Number(a.movieCount > 0) || b.movieCount - a.movieCount);
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {sorted.map((g) => {
        const hue = genreHue(g.slug);
        const cover = covers[g.slug];
        return (
          <li key={g.slug}>
            <Link
              href={`/genres/${g.slug}`}
              className="group relative isolate flex aspect-[16/10] flex-col justify-end overflow-hidden rounded-2xl p-4 shadow-card ring-1 ring-line transition duration-300 ease-cinema hover:-translate-y-1 hover:shadow-pop hover:ring-accent/60"
              style={{ backgroundColor: `hsl(${hue} 40% 16%)` }}
            >
              {cover ? (
                <MovieImage
                  src={cover}
                  alt=""
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                  className="-z-10 object-cover opacity-50 transition duration-500 ease-cinema group-hover:scale-105 group-hover:opacity-70"
                />
              ) : null}
              <div
                className="absolute inset-0 -z-10"
                style={{ backgroundImage: `linear-gradient(to top, hsl(${hue} 60% 8% / 0.95), hsl(${hue} 60% 20% / 0.25))` }}
              />
              <span className="text-lg font-bold text-foreground drop-shadow group-hover:text-accent-strong">{g.name}</span>
              <span className="text-xs text-foreground/70">{g.movieCount > 0 ? `${g.movieCount} phim` : "Chưa có phim"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
