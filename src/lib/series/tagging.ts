// Putting labels on series (server-only). Keyword matching first (./tags); a series still without a "world"
// label may get one from Claude Haiku. Labels an admin picked by hand (source ADMIN) are never overwritten.
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AI_TAG_GUESS_LIMIT, TAG_SOURCE } from "@/lib/constants";
import { guessWorldTagWithAI } from "@/lib/ai/series-tags";
import { isAiGuessConfigured } from "./auto";
import { parseAliases } from "./parse";
import { publicEpisodeWhere } from "./catalog";
import { matchTags, seriesTagText, sortTagSlugs, TAG_BY_SLUG, TAG_DEFS, WORLD_TAGS } from "./tags";

/** Make the Tag table match TAG_DEFS (names/groups/order). Returns slug → id. Cheap: one query when in sync. */
export async function syncTagTable(): Promise<Map<string, string>> {
  const rows = await db.tag.findMany({ select: { id: true, slug: true, name: true, group: true, sortOrder: true } });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const stale = TAG_DEFS.map((d, i) => ({ d, i })).filter(({ d, i }) => {
    const r = bySlug.get(d.slug);
    return !r || r.name !== d.name || r.group !== d.group || r.sortOrder !== i;
  });
  if (stale.length > 0) {
    await db.$transaction(
      stale.map(({ d, i }) =>
        db.tag.upsert({
          where: { slug: d.slug },
          create: { slug: d.slug, name: d.name, group: d.group, sortOrder: i },
          update: { name: d.name, group: d.group, sortOrder: i },
        }),
      ),
    );
    return syncTagTable();
  }
  return new Map(rows.map((r) => [r.slug, r.id]));
}

let anthropicClient: Anthropic | null = null;
function anthropic(): Anthropic | null {
  if (!isAiGuessConfigured()) return null;
  anthropicClient ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY.trim() });
  return anthropicClient;
}

export type RetagResult = { series: number; tagged: number; aiGuessed: number; skippedAdmin: number };

/**
 * Recompute AUTO labels of `seriesIds` (default: every series). Series with an ADMIN label are skipped.
 * `ai`: ask Haiku for a world label when keywords found none (at most AI_TAG_GUESS_LIMIT per call).
 */
export async function retagSeries(
  seriesIds?: string[],
  opts: { ai?: boolean; aiLimit?: number } = {},
): Promise<RetagResult> {
  const tagIds = await syncTagTable();
  const series = await db.series.findMany({
    where: seriesIds ? { id: { in: seriesIds } } : {},
    select: {
      id: true,
      title: true,
      aliases: true,
      tags: { select: { source: true } },
      videos: { where: publicEpisodeWhere, select: { title: true, description: true }, take: 30, orderBy: { publishedAt: "desc" } },
    },
  });

  const client = opts.ai ? anthropic() : null;
  let aiBudget = opts.aiLimit ?? AI_TAG_GUESS_LIMIT;
  const result: RetagResult = { series: series.length, tagged: 0, aiGuessed: 0, skippedAdmin: 0 };

  for (const s of series) {
    if (s.tags.some((t) => t.source === TAG_SOURCE.ADMIN)) {
      result.skippedAdmin++;
      continue;
    }
    const aliases = parseAliases(s.aliases);
    const slugs = matchTags(seriesTagText({ title: s.title, aliases, videoTitles: s.videos.map((v) => v.title) }));
    if (client && aiBudget > 0 && !slugs.some((x) => WORLD_TAGS.some((w) => w.slug === x))) {
      aiBudget--;
      const guess = await guessWorldTagWithAI(client, {
        title: s.title,
        aliases,
        videoTitles: s.videos.map((v) => v.title),
        description: s.videos[0]?.description ?? "",
      });
      if (guess) {
        slugs.push(guess);
        result.aiGuessed++;
      }
    }
    const ids = sortTagSlugs(slugs).flatMap((slug) => (tagIds.has(slug) ? [tagIds.get(slug)!] : []));
    await db.$transaction([
      db.seriesTag.deleteMany({ where: { seriesId: s.id, source: TAG_SOURCE.AUTO } }),
      db.seriesTag.createMany({ data: ids.map((tagId) => ({ seriesId: s.id, tagId, source: TAG_SOURCE.AUTO })), skipDuplicates: true }),
    ]);
    if (ids.length > 0) result.tagged++;
  }
  return result;
}

/**
 * Admin choice: replace every label of the series with `slugs` (all marked ADMIN). An empty choice hands the
 * series back to automatic tagging.
 */
export async function setSeriesTagsByAdmin(seriesId: string, slugs: string[]): Promise<void> {
  const tagIds = await syncTagTable();
  const ids = sortTagSlugs(slugs.filter((s) => TAG_BY_SLUG.has(s))).map((s) => tagIds.get(s)!);
  await db.$transaction([
    db.seriesTag.deleteMany({ where: { seriesId } }),
    db.seriesTag.createMany({ data: ids.map((tagId) => ({ seriesId, tagId, source: TAG_SOURCE.ADMIN })) }),
  ]);
  if (ids.length === 0) await retagSeries([seriesId]);
}

/** Never throws: tagging must not break a sync or an admin action. */
export async function retagSeriesSafely(seriesIds: string[], opts?: { ai?: boolean }): Promise<void> {
  if (seriesIds.length === 0) return;
  try {
    await retagSeries(seriesIds, opts);
  } catch (e) {
    console.warn("[tags] tagging failed:", e instanceof Error ? e.message : e);
  }
}
