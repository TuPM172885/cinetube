// Responsive grid of movie cards (owner: Agent B). Used by catalog pages, /me and admin.
import type { MovieCard } from "@/lib/types";
import MovieCardItem from "@/components/catalog/MovieCardItem";
import { GRID_COLUMNS, listVariant } from "@/components/catalog/card-variant";
import { cx } from "@/components/ui/cx";

export default function MovieGrid({
  movies,
  emptyText = "Chưa có phim nào.",
}: {
  movies: MovieCard[];
  emptyText?: string;
}) {
  if (movies.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  const variant = listVariant(movies);
  return (
    <ul className={cx("grid gap-x-4 gap-y-7", GRID_COLUMNS[variant])}>
      {movies.map((movie, i) => (
        <li key={movie.id} className="animate-fade-in">
          <MovieCardItem movie={movie} variant={variant} eager={i < 4} />
        </li>
      ))}
    </ul>
  );
}
