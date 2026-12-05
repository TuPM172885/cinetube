import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { listGenres } from "@/lib/catalog";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Thể loại",
  description: "Duyệt phim theo thể loại.",
};

export default function GenresPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Thể loại</h1>
      <Suspense
        fallback={
          <div role="status" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <span className="sr-only">Đang tải thể loại…</span>
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-20" />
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
  const genres = await listGenres();
  if (genres.length === 0) {
    return <p className="text-muted">Chưa có thể loại nào.</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {genres.map((g) => (
        <li key={g.slug}>
          <Link
            href={`/genres/${g.slug}`}
            className="group flex h-full flex-col justify-between gap-2 rounded-xl border border-white/10 bg-gradient-to-br from-surface-2 to-surface p-4 transition hover:border-accent/60"
          >
            <span className="text-base font-semibold text-white group-hover:text-accent">{g.name}</span>
            <span className="text-xs text-muted">{g.movieCount > 0 ? `${g.movieCount} phim` : "Chưa có phim"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
