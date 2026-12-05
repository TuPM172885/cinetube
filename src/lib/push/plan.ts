// Pure helpers for web push (no DB, no network): which endpoints may be called, and what to say.
import { episodeLabel } from "@/lib/series/group";

/**
 * Push services of the major browsers. The server POSTs to the subscription's endpoint, so it must be
 * one of these (never an arbitrary URL a client sent us: that would let anyone make us call any host).
 */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge (Chromium), Opera, Samsung Internet
  /^updates\.push\.services\.mozilla\.com$/, // Firefox
  /^[a-z0-9-]+\.push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/, // Safari (macOS, iOS home-screen apps)
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/, // legacy Edge / WNS
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((re) => re.test(url.hostname));
}

/** Push services only accept an https: or mailto: contact (an http://localhost SITE_URL is rejected). */
export function vapidSubject(e: { VAPID_SUBJECT: string; CONTACT_EMAIL: string; SITE_URL: string }): string {
  if (e.VAPID_SUBJECT) return e.VAPID_SUBJECT;
  if (e.CONTACT_EMAIL) return `mailto:${e.CONTACT_EMAIL}`;
  if (e.SITE_URL.startsWith("https://")) return e.SITE_URL;
  return "mailto:webpush@cinetube.invalid"; // local development only
}

/** Only episodes published this recently are announced (an admin confirming old backlog must not spam). */
export const PUSH_FRESH_MS = 3 * 24 * 3600 * 1000;

export type PushEpisode = {
  id: string;
  slug: string;
  seriesId: string;
  videoKind: string;
  seasonFrom: number | null;
  seasonTo: number | null;
  episodeFrom: number | null;
  episodeTo: number | null;
  publishedAt: Date | null;
  seriesConfirmedAt: Date | null;
};

export type PushPayload = { title: string; body: string; url: string; tag: string };

/** Episodes worth announcing: recent, one copy per episode label (several channels upload the same episode). */
export function freshEpisodes(episodes: PushEpisode[], now: Date): PushEpisode[] {
  const seen = new Set<string>();
  return episodes
    .filter((e) => {
      const at = e.publishedAt ?? e.seriesConfirmedAt;
      return at !== null && now.getTime() - at.getTime() <= PUSH_FRESH_MS;
    })
    .sort((a, b) => order(a) - order(b) || (a.publishedAt?.getTime() ?? 0) - (b.publishedAt?.getTime() ?? 0))
    .filter((e) => {
      const key = `${e.seriesId}|${episodeLabel(e)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const order = (e: PushEpisode) => (e.seasonFrom ?? 1) * 100_000 + (e.episodeFrom ?? 0);

/** One notification per series: links to the earliest new episode so the follower watches in order. */
export function seriesPushPayload(series: { id: string; title: string }, episodes: PushEpisode[]): PushPayload | null {
  if (episodes.length === 0) return null;
  const first = episodes[0];
  const body =
    episodes.length === 1
      ? `${episodeLabel(first)} vừa lên CineTube.`
      : `${episodes.length} tập mới: ${episodes.slice(0, 3).map(episodeLabel).join(", ")}${episodes.length > 3 ? "…" : ""}`;
  return { title: `${series.title} có tập mới`, body, url: `/movies/${first.slug}`, tag: `series-${series.id}` };
}
