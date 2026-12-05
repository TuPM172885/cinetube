import { describe, expect, it, vi } from "vitest";
import {
  createYouTubeClient,
  evaluateVideo,
  isRegionBlocked,
  YouTubeApiError,
  type YtVideo,
} from "@/lib/youtube";

const OPTS = { minDurationSec: 40 * 60, region: "VN" };

function video(overrides: Partial<{
  id: string;
  duration: string;
  privacy: string;
  embeddable: boolean;
  live: string;
  allowed: string[];
  blocked: string[];
  views: string;
}> = {}): YtVideo {
  const o = { id: "abcdefghijk", duration: "PT1H45M", privacy: "public", embeddable: true, live: "none", views: "1234", ...overrides };
  return {
    id: o.id,
    snippet: {
      publishedAt: "2024-01-02T03:04:05Z",
      channelId: "UCz75RVbH8q2jdBJ4SnwuZZQ",
      channelTitle: "Kênh Phim",
      title: `  Phim ${o.id}  `,
      description: "Mô tả",
      thumbnails: { high: { url: `https://i.ytimg.com/vi/${o.id}/hqdefault.jpg` } },
      liveBroadcastContent: o.live,
    },
    contentDetails: {
      duration: o.duration,
      ...(o.allowed || o.blocked ? { regionRestriction: { allowed: o.allowed, blocked: o.blocked } } : {}),
    },
    status: { privacyStatus: o.privacy, embeddable: o.embeddable, uploadStatus: "processed" },
    statistics: { viewCount: o.views },
  };
}

describe("evaluateVideo", () => {
  it("accepts a public, embeddable, long video and maps fields", () => {
    const v = evaluateVideo(video(), OPTS);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.fields).toMatchObject({
      youtubeId: "abcdefghijk",
      title: "Phim abcdefghijk",
      durationSec: 6300,
      viewCount: 1234,
      embeddable: true,
      blockedRegions: "[]",
      channelTitle: "Kênh Phim",
    });
    expect(v.fields.publishedAt.toISOString()).toBe("2024-01-02T03:04:05.000Z");
  });

  it.each([
    ["too short", video({ duration: "PT39M59S" }), "TOO_SHORT"],
    ["private", video({ privacy: "private" }), "PRIVATE"],
    ["unlisted", video({ privacy: "unlisted" }), "PRIVATE"],
    ["not embeddable", video({ embeddable: false }), "NOT_EMBEDDABLE"],
    ["live now", video({ live: "live" }), "LIVE"],
    ["upcoming premiere", video({ live: "upcoming" }), "LIVE"],
    ["blocked in VN", video({ blocked: ["US", "VN"] }), "REGION_BLOCKED"],
    ["allow-list without VN", video({ allowed: ["US", "GB"] }), "REGION_BLOCKED"],
    ["zero duration", video({ duration: "P0D" }), "NOT_PROCESSED"],
  ])("rejects %s", (_name, v, reason) => {
    const verdict = evaluateVideo(v, OPTS);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.reason).toBe(reason);
  });

  it("treats a missing video as NOT_FOUND", () => {
    expect(evaluateVideo(undefined, OPTS)).toEqual({ ok: false, reason: "NOT_FOUND", fields: null });
  });

  it("respects minDurationSec = 0 and other regions", () => {
    expect(evaluateVideo(video({ duration: "PT3M" }), { ...OPTS, minDurationSec: 0 }).ok).toBe(true);
    const blockedElsewhere = evaluateVideo(video({ blocked: ["us", "DE"] }), OPTS);
    expect(blockedElsewhere.ok).toBe(true);
    if (blockedElsewhere.ok) expect(blockedElsewhere.fields.blockedRegions).toBe('["DE","US"]');
    expect(evaluateVideo(video({ allowed: ["VN"] }), OPTS).ok).toBe(true);
  });

  it("isRegionBlocked handles no restriction", () => {
    expect(isRegionBlocked({ contentDetails: {} }, "VN")).toBe(false);
  });
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("YouTube client (mocked fetch)", () => {
  it("pages through a playlist and batches videos.list by 50", async () => {
    const ids = Array.from({ length: 75 }, (_, i) => `vid${String(i).padStart(8, "0")}`);
    const fetchMock = vi.fn(async (url: string) => {
      const u = new URL(url);
      expect(u.searchParams.get("key")).toBe("test-key");
      expect(u.pathname).not.toContain("/search");
      if (u.pathname.endsWith("/playlistItems")) {
        const page = u.searchParams.get("pageToken") ? 1 : 0;
        const slice = ids.slice(page * 50, page * 50 + 50);
        return jsonResponse({
          items: slice.map((videoId) => ({ contentDetails: { videoId } })),
          nextPageToken: page === 0 ? "NEXT" : undefined,
        });
      }
      if (u.pathname.endsWith("/videos")) {
        const requested = u.searchParams.get("id")!.split(",");
        expect(requested.length).toBeLessThanOrEqual(50);
        // Pretend every 10th video is deleted (absent from the response) and every 3rd is short.
        return jsonResponse({
          items: requested
            .filter((id) => Number(id.slice(3)) % 10 !== 0)
            .map((id) => video({ id, duration: Number(id.slice(3)) % 3 === 0 ? "PT5M" : "PT1H30M" })),
        });
      }
      throw new Error(`unexpected ${url}`);
    });

    const yt = createYouTubeClient("test-key", fetchMock);
    const playlistIds = await yt.listPlaylistVideoIds("UUxxxxxxxxxxxx");
    expect(playlistIds).toEqual(ids);
    const videos = await yt.getVideos(playlistIds);
    expect(fetchMock).toHaveBeenCalledTimes(4); // 2 playlist pages + 2 video batches
    const byId = new Map(videos.map((v) => [v.id, v]));
    const verdicts = playlistIds.map((id) => evaluateVideo(byId.get(id), OPTS));
    const accepted = verdicts.filter((v) => v.ok).length;
    const reasons = verdicts.flatMap((v) => (v.ok ? [] : [v.reason]));
    expect(reasons.filter((r) => r === "NOT_FOUND")).toHaveLength(8);
    expect(reasons.filter((r) => r === "TOO_SHORT").length).toBeGreaterThan(0);
    expect(accepted + reasons.length).toBe(75);
  });

  it("respects the max cap", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const page = Number(new URL(url).searchParams.get("pageToken") ?? 0);
      return jsonResponse({ items: Array.from({ length: 50 }, (_, i) => ({ contentDetails: { videoId: `v${page}-${i}` } })), nextPageToken: String(page + 1) });
    });
    const ids = await createYouTubeClient("k", fetchMock).listPlaylistVideoIds("PLxxxxxxxxxxxx", 60);
    expect(ids).toHaveLength(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("scanPlaylist terminates on endlessly repeating pages and reports truncation", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ items: Array.from({ length: 50 }, (_, i) => ({ contentDetails: { videoId: `v${i}` } })), nextPageToken: "MORE" }),
    );
    const scan = await createYouTubeClient("k", fetchMock).scanPlaylist("PLxxxxxxxxxxxx", { max: 120 });
    expect(scan).toMatchObject({ truncated: true, stoppedEarly: false, pages: 3 });
    expect(scan.ids).toHaveLength(50); // de-duplicated
  });

  it("scanPlaylist exposes publish dates and honours stopAfterPage", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const page = Number(new URL(url).searchParams.get("pageToken") ?? 0);
      return jsonResponse({
        items: [{ contentDetails: { videoId: `p${page}`, videoPublishedAt: "2024-05-01T00:00:00Z" } }, { contentDetails: { videoId: `q${page}` } }],
        nextPageToken: page < 5 ? String(page + 1) : undefined,
      });
    });
    const yt = createYouTubeClient("k", fetchMock);
    const first = await yt.listPlaylistPage("UUxxxxxxxxxxxx");
    expect(first.entries[0].publishedAt?.toISOString()).toBe("2024-05-01T00:00:00.000Z");
    expect(first.entries[1].publishedAt).toBeNull();
    const scan = await yt.scanPlaylist("UUxxxxxxxxxxxx", { max: 1000, stopAfterPage: (p) => p.videoIds.includes("p1") });
    expect(scan).toMatchObject({ ids: ["p0", "q0", "p1", "q1"], truncated: false, stoppedEarly: true, pages: 2 });
    const full = await yt.scanPlaylist("UUxxxxxxxxxxxx", { max: 1000 });
    expect(full).toMatchObject({ truncated: false, stoppedEarly: false, pages: 6 });
  });

  it("resolves a channel by handle with forHandle", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(new URL(url).searchParams.get("forHandle")).toBe("@BlenderStudio");
      return jsonResponse({ items: [{ id: "UCz75RVbH8q2jdBJ4SnwuZZQ", snippet: { title: "Blender Studio" }, contentDetails: { relatedPlaylists: { uploads: "UUz75RVbH8q2jdBJ4SnwuZZQ" } } }] });
    });
    const ch = await createYouTubeClient("k", fetchMock).getChannel({ handle: "BlenderStudio" });
    expect(ch?.contentDetails?.relatedPlaylists?.uploads).toBe("UUz75RVbH8q2jdBJ4SnwuZZQ");
  });

  const errorCases: [string, number, unknown, string][] = [
    ["quota", 403, { error: { code: 403, message: "The request cannot be completed because you have exceeded your quota.", errors: [{ reason: "quotaExceeded" }] } }, "QUOTA_EXCEEDED"],
    ["invalid key", 400, { error: { code: 400, message: "API key not valid. Please pass a valid API key.", errors: [{ reason: "badRequest" }] } }, "KEY_INVALID"],
    ["api disabled", 403, { error: { code: 403, message: "YouTube Data API v3 has not been used in project 1 before or it is disabled.", errors: [{ reason: "accessNotConfigured" }] } }, "ACCESS_DENIED"],
    ["playlist not found", 404, { error: { code: 404, message: "The playlist identified with the request's playlistId parameter cannot be found.", errors: [{ reason: "playlistNotFound" }] } }, "NOT_FOUND"],
    ["server error", 500, "oops", "HTTP"],
  ];
  it.each(errorCases)("maps %s to %s", async (_name, status, body, code) => {
    const fetchMock = vi.fn(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status }));
    const err = await createYouTubeClient("k", fetchMock).listPlaylistPage("PLxxxxxxxxxxxx").catch((e) => e);
    expect(err).toBeInstanceOf(YouTubeApiError);
    expect(err.code).toBe(code);
    expect(err.message.length).toBeGreaterThan(10);
  });

  it("refuses to call without a key", async () => {
    const fetchMock = vi.fn();
    const err = await createYouTubeClient("  ", fetchMock).getVideos(["abc"]).catch((e) => e);
    expect(err.code).toBe("NO_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("wraps network failures", async () => {
    const err = await createYouTubeClient("k", async () => {
      throw new TypeError("fetch failed");
    }).getVideos(["abc"]).catch((e) => e);
    expect(err.code).toBe("NETWORK");
  });
});
