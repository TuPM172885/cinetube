import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { MOVIE_STATUS } from "@/lib/constants";
import { watchableOnly } from "@/lib/catalog";
import { listSeriesSlugs } from "@/lib/series/catalog";

// Public catalog pages only (no auth/admin/me). Regenerated hourly; a single sitemap holds
// up to 50k URLs, far more than an MVP catalog, so no generateSitemaps() split yet.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const base = env.SITE_URL.replace(/\/+$/, "");
  const [movies, genres, series] = await Promise.all([
    db.movie.findMany({
      where: watchableOnly,
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    }),
    db.genre.findMany({
      where: { movies: { some: { status: MOVIE_STATUS.ACTIVE } } },
      select: { slug: true },
    }),
    listSeriesSlugs(),
  ]);

  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/movies`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/genres`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/series`, changeFrequency: "daily", priority: 0.9 },
    ...series.map((s) => ({ url: `${base}/series/${s.slug}`, lastModified: s.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
    ...genres.map((g) => ({ url: `${base}/genres/${g.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...movies.map((m) => ({
      url: `${base}/movies/${m.slug}`,
      lastModified: m.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
