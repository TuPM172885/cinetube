// Decide whether a YouTube video can be shown on CineTube, and map it to Movie fields.
import { parseIsoDuration } from "./duration";
import { bestThumbnail, type YtVideo } from "./client";

export type VideoFilterOptions = {
  /** Minimum length in seconds (per source, or MIN_MOVIE_DURATION_MIN × 60). 0 disables the check. */
  minDurationSec: number;
  /** ISO 3166-1 alpha-2 country the site serves (APP_REGION). */
  region: string;
};

/**
 * Why a video was rejected. "Playability" reasons mean the video is broken for our viewers
 * (used by the health check to hide stored movies); the others are only catalog rules for new videos.
 */
export type RejectReason =
  | "NOT_FOUND"
  | "PRIVATE"
  | "NOT_EMBEDDABLE"
  | "REGION_BLOCKED"
  | "LIVE"
  | "NOT_PROCESSED"
  | "TOO_SHORT";

export const PLAYABILITY_REASONS: ReadonlySet<RejectReason> = new Set([
  "NOT_FOUND",
  "PRIVATE",
  "NOT_EMBEDDABLE",
  "REGION_BLOCKED",
]);

/** Movie columns derived from a YouTube video (no slug / status / source — the caller decides those). */
export type VideoFields = {
  youtubeId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  durationSec: number;
  publishedAt: Date;
  channelId: string;
  channelTitle: string;
  viewCount: number;
  embeddable: boolean;
  /** JSON array string, see Movie.blockedRegions. */
  blockedRegions: string;
};

export type VideoVerdict =
  | { ok: true; fields: VideoFields }
  | { ok: false; reason: RejectReason; fields: VideoFields | null };

/** True when the video cannot be watched from `region` according to contentDetails.regionRestriction. */
export function isRegionBlocked(video: Pick<YtVideo, "contentDetails">, region: string): boolean {
  const rr = video.contentDetails?.regionRestriction;
  if (!rr) return false;
  const r = region.toUpperCase();
  if (rr.allowed) return !rr.allowed.map((c) => c.toUpperCase()).includes(r);
  if (rr.blocked) return rr.blocked.map((c) => c.toUpperCase()).includes(r);
  return false;
}

/** Blocked-country list to store. With an allow-list we only know about our own region, so record that. */
export function blockedRegionsOf(video: Pick<YtVideo, "contentDetails">, region: string): string[] {
  const rr = video.contentDetails?.regionRestriction;
  if (!rr) return [];
  if (rr.blocked) return [...new Set(rr.blocked.map((c) => c.toUpperCase()))].sort();
  if (rr.allowed && isRegionBlocked(video, region)) return [region.toUpperCase()];
  return [];
}

export function videoToFields(video: YtVideo, region: string): VideoFields | null {
  const sn = video.snippet;
  if (!sn) return null;
  return {
    youtubeId: video.id,
    title: sn.title.trim(),
    description: (sn.description ?? "").trim(),
    thumbnailUrl: bestThumbnail(sn.thumbnails, video.id),
    durationSec: parseIsoDuration(video.contentDetails?.duration) ?? 0,
    publishedAt: new Date(sn.publishedAt),
    channelId: sn.channelId,
    channelTitle: sn.channelTitle,
    viewCount: clampInt(Number(video.statistics?.viewCount ?? 0)),
    embeddable: video.status?.embeddable !== false && video.status?.privacyStatus !== "private",
    blockedRegions: JSON.stringify(blockedRegionsOf(video, region)),
  };
}

/** Apply the catalog rules. A missing video (undefined) is NOT_FOUND. Order: playability first, then catalog rules. */
export function evaluateVideo(video: YtVideo | undefined, opts: VideoFilterOptions): VideoVerdict {
  if (!video || !video.snippet) return { ok: false, reason: "NOT_FOUND", fields: null };
  const fields = videoToFields(video, opts.region);
  const reject = (reason: RejectReason): VideoVerdict => ({ ok: false, reason, fields });

  if (video.status?.privacyStatus && video.status.privacyStatus !== "public") {
    // Unlisted videos are still embeddable, but we only list public catalog entries.
    return reject("PRIVATE");
  }
  if (video.status?.embeddable === false) return reject("NOT_EMBEDDABLE");
  if (isRegionBlocked(video, opts.region)) return reject("REGION_BLOCKED");
  const live = video.snippet.liveBroadcastContent;
  if (live === "live" || live === "upcoming") return reject("LIVE");
  if (video.status?.uploadStatus && !["processed", "uploaded"].includes(video.status.uploadStatus)) return reject("NOT_PROCESSED");
  if (!fields || fields.durationSec <= 0) return reject("NOT_PROCESSED");
  if (opts.minDurationSec > 0 && fields.durationSec < opts.minDurationSec) return reject("TOO_SHORT");
  return { ok: true, fields };
}

/** Human-readable (Vietnamese) reason, for logs. */
export const REJECT_REASON_LABEL: Record<RejectReason, string> = {
  NOT_FOUND: "video đã bị xóa hoặc không tồn tại",
  PRIVATE: "video không công khai",
  NOT_EMBEDDABLE: "chủ kênh tắt nhúng",
  REGION_BLOCKED: "bị chặn ở khu vực",
  LIVE: "đang/sắp phát trực tiếp",
  NOT_PROCESSED: "video chưa xử lý xong",
  TOO_SHORT: "ngắn hơn thời lượng tối thiểu",
};

function clampInt(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  // SQLite INTEGER is 64-bit but Prisma `Int` is 32-bit.
  return Math.min(Math.floor(n), 2_147_483_647);
}
