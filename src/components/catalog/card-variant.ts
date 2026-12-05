// Which card shape to use. Pure (unit-tested in tests/catalog/card-variant.test.ts).

export type CardVariant = "poster" | "landscape";

/**
 * A list uses ONE shape so rows/grids stay aligned: 2:3 posters only when every movie has a
 * TMDB poster, otherwise the sharp 16:9 YouTube frame (never a poster-shaped crop of it).
 */
export function listVariant(movies: ReadonlyArray<{ posterUrl: string | null }>): CardVariant {
  return movies.length > 0 && movies.every((m) => Boolean(m.posterUrl)) ? "poster" : "landscape";
}

/** Responsive grid columns per shape (landscape cards are wider, so fewer per row). */
export const GRID_COLUMNS: Record<CardVariant, string> = {
  poster: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  landscape: "grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
};

/** next/image `sizes` matching GRID_COLUMNS. */
export const GRID_SIZES: Record<CardVariant, string> = {
  poster: "(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw",
  landscape: "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 440px) 50vw, 100vw",
};

/** Fixed card width inside horizontal rows. */
export const ROW_ITEM_WIDTH: Record<CardVariant, string> = {
  poster: "w-36 sm:w-44",
  landscape: "w-64 sm:w-72",
};

export const ROW_SIZES: Record<CardVariant, string> = {
  poster: "(min-width: 640px) 176px, 144px",
  landscape: "(min-width: 640px) 288px, 256px",
};
