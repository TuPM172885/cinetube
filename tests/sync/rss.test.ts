import { describe, expect, it, vi } from "vitest";
import { fetchRssVideoIds, parseRssVideoIds, rssUrl } from "@/lib/youtube/rss";

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <yt:channelId>UCT6QDt-BndIHyzL_E5eza2Q</yt:channelId>
 <entry><id>yt:video:AbCdEfGhIj1</id><yt:videoId>AbCdEfGhIj1</yt:videoId><title>PHẦN 5 - TẬP 10 | X</title></entry>
 <entry><id>yt:video:Zz_-Yy09xx2</id><yt:videoId> Zz_-Yy09xx2 </yt:videoId></entry>
 <entry><yt:videoId>AbCdEfGhIj1</yt:videoId></entry>
 <entry><yt:videoId>bad id!</yt:videoId></entry>
</feed>`;

describe("YouTube RSS", () => {
  it("builds channel and playlist feed URLs", () => {
    expect(rssUrl({ type: "CHANNEL", youtubeId: "UCabc" })).toBe("https://www.youtube.com/feeds/videos.xml?channel_id=UCabc");
    expect(rssUrl({ type: "PLAYLIST", youtubeId: "PLxyz" })).toBe("https://www.youtube.com/feeds/videos.xml?playlist_id=PLxyz");
  });

  it("extracts unique, well-formed video ids in feed order", () => {
    expect(parseRssVideoIds(FEED)).toEqual(["AbCdEfGhIj1", "Zz_-Yy09xx2"]);
    expect(parseRssVideoIds("<feed></feed>")).toEqual([]);
  });

  it("fetches a feed and reports HTTP errors", async () => {
    const ok = vi.fn(async () => new Response(FEED, { status: 200 }));
    await expect(fetchRssVideoIds({ type: "CHANNEL", youtubeId: "UCx" }, ok as unknown as typeof fetch)).resolves.toHaveLength(2);
    const gone = vi.fn(async () => new Response("", { status: 404 }));
    await expect(fetchRssVideoIds({ type: "CHANNEL", youtubeId: "UCx" }, gone as unknown as typeof fetch)).rejects.toThrow(/404/);
  });
});
