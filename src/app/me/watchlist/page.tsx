import { Suspense } from "react";
import type { Metadata } from "next";
import MovieGrid from "@/components/catalog/MovieGrid";
import { requireUser } from "@/lib/auth/session";
import { getWatchlist } from "@/lib/user";
import ListSkeleton from "@/components/user/ListSkeleton";

export const metadata: Metadata = { title: "Danh sách của tôi", robots: { index: false } };

export default function WatchlistPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <WatchlistContent />
    </Suspense>
  );
}

async function WatchlistContent() {
  const user = await requireUser("/me/watchlist");
  const movies = await getWatchlist(user.id);
  return (
    <section>
      <p className="mb-4 text-sm text-neutral-400">{movies.length} phim đã lưu</p>
      <MovieGrid
        movies={movies}
        emptyText="Bạn chưa lưu phim nào. Bấm “Thêm vào danh sách” ở trang phim để lưu lại xem sau."
      />
    </section>
  );
}
