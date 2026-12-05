// Catalog display helpers (pure; unit-tested in tests/catalog/catalog-view.test.ts).

export type CatalogView = "grid" | "list";

/** `?view=list` → "list"; anything else is the default grid. */
export function parseView(v: string | string[] | undefined): CatalogView {
  return (Array.isArray(v) ? v[0] : v) === "list" ? "list" : "grid";
}

/** Adds `view=list` to a catalog href built by buildCatalogHref (grid is the default, so it's omitted). */
export function withView(href: string, view: CatalogView): string {
  if (view === "grid") return href;
  return `${href}${href.includes("?") ? "&" : "?"}view=list`;
}

/** Stable hue (0–359) per genre slug, for banner/tile accents. */
export function genreHue(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h % 360;
}
