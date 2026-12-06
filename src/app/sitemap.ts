import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { watchableOnly } from "@/lib/catalog";
import { listSeriesSlugs } from "@/lib/series/catalog";

// Public catalog pages only (no auth/admin/me). Regenerated hourly; a single sitemap holds
// up to 50k URLs, far more than an MVP catalog, so no generateSitemaps() split yet.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const base = env.SITE_URL.replace(/\/+$/, "");
  const [movies, series] = await Promise.all([
    db.movie.findMany({
      where: watchableOnly,
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    }),
    listSeriesSlugs(),
  ]);

  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    ...series.map((s) => ({ url: `${base}/series/${s.slug}`, lastModified: s.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
    ...movies.map((m) => ({
      url: `${base}/movies/${m.slug}`,
      lastModified: m.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
