// Web push (server-only): store subscriptions, announce new episodes of followed series.
// Needs VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (`npm run push:keys`); without them push is simply off.
import * as webpush from "web-push";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { publicEpisodeWhere } from "@/lib/series/catalog";
import { freshEpisodes, seriesPushPayload, vapidSubject, type PushEpisode, type PushPayload } from "./plan";

export function isPushConfigured(): boolean {
  return env.VAPID_PUBLIC_KEY.length > 0 && env.VAPID_PRIVATE_KEY.length > 0;
}

/** The public key browsers need to subscribe; "" when push is off. Safe to send to the client. */
export function vapidPublicKey(): string {
  return isPushConfigured() ? env.VAPID_PUBLIC_KEY : "";
}

function vapidDetails() {
  return { subject: vapidSubject(env), publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
}

type Endpoint = { id: string; endpoint: string; p256dh: string; auth: string };

/** Send one notification. Returns false when the subscription is gone (it is deleted). Throws on other errors. */
export async function sendPush(target: Endpoint, payload: PushPayload): Promise<boolean> {
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      { vapidDetails: vapidDetails(), TTL: 24 * 3600, urgency: "normal", topic: payload.tag.slice(0, 32) },
    );
    await db.pushEndpoint.updateMany({ where: { id: target.id }, data: { lastSentAt: new Date() } });
    return true;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      // Unsubscribed, expired or the browser data was cleared.
      await db.pushEndpoint.deleteMany({ where: { id: target.id } });
      return false;
    }
    throw e;
  }
}

export type NotifyResult = { episodes: number; series: number; sent: number; removed: number; errors: string[] };

/** At most this many notifications per run (a run is hourly; one per follower device per series). */
const MAX_SENDS_PER_RUN = 2000;

/**
 * Announce episodes that became public and have not been announced yet. Every pending episode is marked
 * first (so overlapping runs never double-send); only recent ones (PUSH_FRESH_MS) are actually announced.
 */
export async function notifyNewEpisodes(now = new Date()): Promise<NotifyResult> {
  const result: NotifyResult = { episodes: 0, series: 0, sent: 0, removed: 0, errors: [] };
  if (!isPushConfigured()) return result;

  const pending: PushEpisode[] = await db.movie.findMany({
    where: { ...publicEpisodeWhere, seriesId: { not: null }, seriesConfirmedAt: { not: null }, pushNotifiedAt: null },
    orderBy: { seriesConfirmedAt: "asc" },
    take: 500,
    select: {
      id: true,
      slug: true,
      seriesId: true,
      videoKind: true,
      seasonFrom: true,
      seasonTo: true,
      episodeFrom: true,
      episodeTo: true,
      publishedAt: true,
      seriesConfirmedAt: true,
    },
  }) as PushEpisode[];
  if (pending.length === 0) return result;
  const claimed = await db.movie.updateMany({
    where: { id: { in: pending.map((e) => e.id) }, pushNotifiedAt: null },
    data: { pushNotifiedAt: now },
  });
  if (claimed.count === 0) return result; // another run took them

  const fresh = freshEpisodes(pending, now);
  result.episodes = fresh.length;
  const bySeries = new Map<string, PushEpisode[]>();
  for (const e of fresh) bySeries.set(e.seriesId, [...(bySeries.get(e.seriesId) ?? []), e]);
  if (bySeries.size === 0) return result;

  const series = await db.series.findMany({
    where: { id: { in: [...bySeries.keys()] }, hiddenByAdmin: false },
    select: {
      id: true,
      title: true,
      follows: { select: { user: { select: { pushEndpoints: { select: { id: true, endpoint: true, p256dh: true, auth: true } } } } } },
    },
  });

  let budget = MAX_SENDS_PER_RUN;
  for (const s of series) {
    const payload = seriesPushPayload(s, bySeries.get(s.id) ?? []);
    if (!payload) continue;
    result.series++;
    for (const follow of s.follows) {
      for (const ep of follow.user.pushEndpoints) {
        if (budget-- <= 0) {
          result.errors.push(`Dừng sau ${MAX_SENDS_PER_RUN} thông báo.`);
          return result;
        }
        try {
          if (await sendPush(ep, payload)) result.sent++;
          else result.removed++;
        } catch (e) {
          result.errors.push(e instanceof Error ? e.message : String(e));
        }
      }
    }
  }
  result.errors = [...new Set(result.errors)].slice(0, 5);
  return result;
}
