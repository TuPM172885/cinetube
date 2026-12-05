// Pure helpers for syncSource (unit-tested, no DB / network).
import type { PlaylistEntry } from "@/lib/youtube/client";

/** Absolute safety cap on playlist items scanned per source per sync (≈ 400 quota units of ids). */
export const PLAYLIST_HARD_CAP = 20000;

/** Already-stored videos whose details are re-fetched per sync (the health check rotates through the rest). */
export const REFRESH_EXISTING_LIMIT = 200;

/** Uploads early stop: items published this long before the last sync are considered already seen. */
export const UPLOADS_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Which ids need a videos.list call: every id not stored yet (never dropped), plus at most
 * `refreshLimit` stored ones (in playlist order, i.e. newest first for uploads) to refresh their stats.
 */
export function planVideoFetch(ids: string[], known: ReadonlySet<string>, refreshLimit = REFRESH_EXISTING_LIMIT) {
  const newIds: string[] = [];
  const refreshIds: string[] = [];
  for (const id of ids) {
    if (!known.has(id)) newIds.push(id);
    else if (refreshIds.length < refreshLimit) refreshIds.push(id);
  }
  return { newIds, refreshIds };
}

/**
 * Newest-first uploads playlist: stop paging once a whole page holds nothing new, i.e. every entry is
 * either already stored or was published well before the previous successful sync (`cutoff`).
 * Without a cutoff (first sync) only "already stored" counts, so an initial sync reads everything.
 */
export function uploadsPageIsSettled(entries: PlaylistEntry[], known: ReadonlySet<string>, cutoff: Date | null): boolean {
  if (entries.length === 0) return false;
  return entries.every(
    (e) => known.has(e.videoId) || (cutoff !== null && e.publishedAt !== null && e.publishedAt.getTime() < cutoff.getTime()),
  );
}

export function uploadsCutoff(lastSyncedAt: Date | null): Date | null {
  return lastSyncedAt ? new Date(lastSyncedAt.getTime() - UPLOADS_LOOKBACK_MS) : null;
}

/**
 * Classify a Prisma unique-constraint error (P2002) on Movie by its `meta.target`.
 * Returns null when `e` is not a P2002, "unknown" when the target cannot be read.
 * Target may be a field list (["slug"]) or an index name ("Movie_slug_key") depending on the driver.
 */
export function uniqueViolationTarget(e: unknown): "slug" | "youtubeId" | "unknown" | null {
  if (typeof e !== "object" || e === null || (e as { code?: unknown }).code !== "P2002") return null;
  const target = (e as { meta?: { target?: unknown } }).meta?.target;
  const text = (Array.isArray(target) ? target.join(",") : typeof target === "string" ? target : "").toLowerCase();
  if (text.includes("youtubeid")) return "youtubeId";
  if (text.includes("slug")) return "slug";
  return "unknown";
}

export function truncationWarning(cap: number): string {
  return `Cảnh báo: danh sách phát có hơn ${cap} video — chỉ quét ${cap} mục đầu tiên ở lần đồng bộ này.`;
}
