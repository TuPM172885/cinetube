// YouTube RSS feeds: the newest ~15 uploads of a channel or playlist, free (no API quota).
// Used hourly to spot new episodes fast; details still come from videos.list (1 unit / 50 ids).

export type RssSource = { type: string; youtubeId: string };

export function rssUrl(source: RssSource): string {
  const param = source.type === "PLAYLIST" ? "playlist_id" : "channel_id";
  return `https://www.youtube.com/feeds/videos.xml?${param}=${encodeURIComponent(source.youtubeId)}`;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Video ids of a feed, in feed order (newest first), without duplicates or malformed ids. */
export function parseRssVideoIds(xml: string): string[] {
  const ids = new Set<string>();
  for (const m of xml.matchAll(/<yt:videoId>\s*([^<\s]+)\s*<\/yt:videoId>/g)) {
    if (VIDEO_ID.test(m[1])) ids.add(m[1]);
  }
  return [...ids];
}

/** Fetch a feed's video ids. Throws with a readable message on HTTP errors (404: channel/playlist gone). */
export async function fetchRssVideoIds(source: RssSource, fetchImpl: typeof fetch = fetch): Promise<string[]> {
  const res = await fetchImpl(rssUrl(source), { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`RSS ${source.youtubeId}: HTTP ${res.status}`);
  return parseRssVideoIds(await res.text());
}
