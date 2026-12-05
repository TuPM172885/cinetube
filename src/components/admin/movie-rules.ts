// Pure rules for the admin "Ẩn/Hiện" control (shared by the page and the server action; unit-tested).
import { MOVIE_STATUS } from "@/lib/constants";
import { parseBlockedRegions } from "@/lib/sync/health";

export type PublishableMovie = { status: string; embeddable: boolean; blockedRegions: string };

/**
 * Why a movie cannot be made ACTIVE by an admin, or null when it can.
 * REMOVED (deleted/private on YouTube), non-embeddable or region-blocked videos would only show a broken player.
 */
export function publishBlockReason(movie: PublishableMovie, region: string): string | null {
  if (movie.status === MOVIE_STATUS.REMOVED) return "Video đã bị gỡ trên YouTube, không thể hiện lại.";
  if (!movie.embeddable) return "Video không cho phép nhúng (embed) nên không thể phát trên CineTube.";
  const r = region.toUpperCase();
  if (parseBlockedRegions(movie.blockedRegions).includes(r)) {
    return `Video bị chặn tại khu vực ${r} nên không thể phát trên CineTube.`;
  }
  return null;
}

/** Label for a hidden movie: hidden by hand vs. hidden automatically by sync/health checks. */
export function hiddenKindLabel(movie: { status: string; hiddenByAdmin: boolean }): string | null {
  if (movie.status !== MOVIE_STATUS.HIDDEN) return null;
  return movie.hiddenByAdmin ? "Ẩn thủ công" : "Ẩn tự động";
}
