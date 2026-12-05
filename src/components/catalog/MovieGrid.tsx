// Responsive grid of movie cards (owner: Agent B). Used by catalog pages, /me and admin.
import type { MovieCard } from "@/lib/types";
import MovieCardItem from "@/components/catalog/MovieCardItem";

export default function MovieGrid({
  movies,
  emptyText = "Chưa có phim nào.",
}: {
  movies: MovieCard[];
  emptyText?: string;
}) {
  if (movies.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/15 px-6 py-12 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {movies.map((movie, i) => (
        <li key={movie.id}>
          <MovieCardItem movie={movie} eager={i < 6} />
        </li>
      ))}
    </ul>
  );
}
