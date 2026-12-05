// syncSource / upsertVideos against an in-memory fake DB and a mocked YouTube API.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlaylistEntry } from "@/lib/youtube/client";

type Row = Record<string, unknown> & { id: string; youtubeId: string; slug: string; status: string };

const state = vi.hoisted(() => ({
  movies: [] as Row[],
  series: [] as { id: string; title: string; aliases: string }[],
  /** Overrides for the mocked video details (title / duration) by id. */
  videoOverride: {} as Record<string, { title?: string; duration?: string }>,
  source: null as null | Record<string, unknown>,
  /** Called before each movie.create; may throw to simulate races. */
  beforeCreate: null as null | ((data: Record<string, unknown>) => void),
}));

vi.mock("@/lib/env", () => ({
  env: {
    DATABASE_URL: "file:test",
    YOUTUBE_API_KEY: "yt-key",
    TMDB_API_KEY: "",
    ANTHROPIC_API_KEY: "",
    MIN_MOVIE_DURATION_MIN: 40,
    APP_REGION: "VN",
    ADMIN_EMAILS: "",
    CRON_SECRET: "",
  },
  adminEmails: [],
}));

const auto = vi.hoisted(() => ({
  aiGuessUnmatched: vi.fn(async () => 0),
  autoConfirmSeries: vi.fn(async () => 0),
}));
vi.mock("@/lib/series/auto", () => auto);

vi.mock("@/lib/db", () => {
  const pick = (row: Row, select?: Record<string, boolean>) =>
    select ? Object.fromEntries(Object.keys(select).map((k) => [k, row[k]])) : { ...row };
  let seq = 0;
  return {
    db: {
      source: {
        findUnique: async () => state.source,
        update: async ({ data }: { data: Record<string, unknown> }) => Object.assign(state.source!, data),
      },
      series: { findMany: async () => state.series },
      syncLog: { create: async () => ({ id: "log" }), update: async () => ({}) },
      movie: {
        findMany: async ({
          where,
          select,
        }: {
          where: { youtubeId?: { in: string[] }; id?: { in: string[] }; seriesId?: { not: null } };
          select?: Record<string, boolean>;
        }) =>
          state.movies
            .filter((m) => (where.youtubeId ? where.youtubeId.in.includes(m.youtubeId) : where.id!.in.includes(m.id)))
            .filter((m) => !where.seriesId || m.seriesId != null)
            .map((m) => pick(m, select)),
        findUnique: async ({ where, select }: { where: { slug?: string; youtubeId?: string }; select?: Record<string, boolean> }) => {
          const row = state.movies.find((m) => (where.slug ? m.slug === where.slug : m.youtubeId === where.youtubeId));
          return row ? pick(row, select) : null;
        },
        create: async ({ data }: { data: Record<string, unknown> }) => {
          state.beforeCreate?.(data);
          // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop the relation input
          const { source: _s, series, ...rest } = data as Record<string, unknown> & { series?: { connect: { id: string } } };
          if (series) rest.seriesId = series.connect.id;
          if (state.movies.some((m) => m.youtubeId === rest.youtubeId)) throw p2002(["youtubeId"]);
          if (state.movies.some((m) => m.slug === rest.slug)) throw p2002(["slug"]);
          const row = { id: `m${++seq}`, hiddenByAdmin: false, ...rest } as unknown as Row;
          state.movies.push(row);
          return row;
        },
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) =>
          Object.assign(state.movies.find((m) => m.id === where.id)!, data),
      },
    },
  };
});

function p2002(target: unknown) {
  return Object.assign(new Error("Unique constraint failed"), { code: "P2002", meta: { target } });
}

const { syncSource } = await import("@/lib/sync");
const { planVideoFetch, uniqueViolationTarget, uploadsPageIsSettled, uploadsCutoff, PLAYLIST_HARD_CAP } = await import("@/lib/sync/plan");

const vid = (i: number) => `vid${String(i).padStart(8, "0")}`; // 11 chars

function ytVideo(id: string) {
  const o = state.videoOverride[id] ?? {};
  return {
    id,
    snippet: { publishedAt: "2024-01-01T00:00:00Z", channelId: "UC", channelTitle: "C", title: o.title ?? `Phim ${id}`, thumbnails: {}, liveBroadcastContent: "none" },
    contentDetails: { duration: o.duration ?? "PT1H30M" },
    status: { privacyStatus: "public", embeddable: true, uploadStatus: "processed" },
    statistics: { viewCount: "5" },
  };
}

/** Mock YouTube: playlist with `ids` (with optional publish dates), every video healthy. */
function mockYouTube(ids: string[], published?: (i: number) => string) {
  const calls = { pages: 0, detailIds: [] as string[] };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const u = new URL(url);
      if (u.pathname.endsWith("/playlistItems")) {
        calls.pages++;
        const page = Number(u.searchParams.get("pageToken") ?? 0);
        const slice = ids.slice(page * 50, page * 50 + 50);
        const items = slice.map((videoId, k) => ({
          contentDetails: { videoId, ...(published ? { videoPublishedAt: published(page * 50 + k) } : {}) },
        }));
        const next = (page + 1) * 50 < ids.length ? String(page + 1) : undefined;
        return Response.json({ items, nextPageToken: next });
      }
      if (u.pathname.endsWith("/videos")) {
        const requested = u.searchParams.get("id")!.split(",");
        calls.detailIds.push(...requested);
        return Response.json({ items: requested.map(ytVideo) });
      }
      throw new Error(`unexpected ${url}`);
    }),
  );
  return calls;
}

function storeMovie(youtubeId: string, extra: Partial<Row> = {}) {
  state.movies.push({
    id: `s-${youtubeId}`,
    youtubeId,
    slug: `slug-${youtubeId}`,
    status: "ACTIVE",
    embeddable: true,
    blockedRegions: "[]",
    hiddenByAdmin: false,
    ...extra,
  });
}

beforeEach(() => {
  state.movies = [];
  state.beforeCreate = null;
  state.series = [];
  state.videoOverride = {};
  state.source = { id: "src1", type: "PLAYLIST", youtubeId: "PLbig", uploadsPlaylistId: null, lastSyncedAt: null };
});

describe("syncSource — large playlists", () => {
  it("pages through a >1000-item playlist and fetches details only for new ids (+ bounded refresh)", async () => {
    const ids = Array.from({ length: 1230 }, (_, i) => vid(i));
    ids.slice(0, 1100).forEach((id) => storeMovie(id)); // already stored; new items are at the end
    const calls = mockYouTube(ids);

    const r = await syncSource("src1");
    expect(r.error).toBeUndefined();
    expect(calls.pages).toBe(25);
    expect(r.added).toBe(130);
    expect(state.movies.filter((m) => m.youtubeId >= vid(1100))).toHaveLength(130);
    // 130 new + at most 200 refreshed stored ones — not all 1230.
    expect(calls.detailIds).toHaveLength(130 + 200);
    expect(r.updated).toBe(200);
  });

  it("stops at the hard cap and reports truncation", async () => {
    const ids = Array.from({ length: 120 }, (_, i) => vid(i));
    const calls = mockYouTube(ids);
    const r = await syncSource("src1", { maxVideos: 60 });
    expect(calls.pages).toBe(2);
    expect(r.added).toBe(60);
    expect(r.error).toMatch(/60/);
    expect(PLAYLIST_HARD_CAP).toBe(20000);
  });

  it("stops writing at the time budget and reports what is left for the next run", async () => {
    const ids = Array.from({ length: 40 }, (_, i) => vid(i));
    mockYouTube(ids);
    const r = await syncSource("src1", { timeBudgetMs: -1 }); // already past the deadline
    expect(r.added).toBe(0);
    expect(r.remaining).toBe(40);
    expect(r.error).toMatch(/còn 40 video/);

    const again = await syncSource("src1"); // next run imports everything
    expect(again.added).toBe(40);
    expect(again.remaining).toBeUndefined();
    expect(again.error).toBeUndefined();
  });

  it("uploads playlists stop early once a page has nothing new, but keep every new item", async () => {
    state.source = { id: "src1", type: "CHANNEL", youtubeId: "UC1", uploadsPlaylistId: "UU1", lastSyncedAt: new Date("2024-06-01") };
    const ids = Array.from({ length: 200 }, (_, i) => vid(i)); // newest first
    ids.slice(30).forEach((id) => storeMovie(id)); // 30 new uploads since last sync
    const calls = mockYouTube(ids, (i) => (i < 30 ? "2024-06-10T00:00:00Z" : "2024-01-01T00:00:00Z"));

    const r = await syncSource("src1");
    expect(calls.pages).toBe(2); // page 1 has new items, page 2 is settled → stop (4 pages total)
    expect(r.added).toBe(30);
    expect(r.error).toBeUndefined();
  });

  it("fullScan disables the uploads early stop", async () => {
    state.source = { id: "src1", type: "CHANNEL", youtubeId: "UC1", uploadsPlaylistId: "UU1", lastSyncedAt: new Date("2024-06-01") };
    const ids = Array.from({ length: 200 }, (_, i) => vid(i));
    ids.slice(0, 150).forEach((id) => storeMovie(id));
    const calls = mockYouTube(ids, () => "2024-01-01T00:00:00Z");
    const r = await syncSource("src1", { fullScan: true });
    expect(calls.pages).toBe(4);
    expect(r.added).toBe(50);
  });
});

describe("syncSource — unique-constraint races", () => {
  it("youtubeId conflict (concurrent sync) updates the row instead of aborting the batch", async () => {
    const ids = [vid(1), vid(2), vid(3)];
    mockYouTube(ids);
    state.beforeCreate = (data) => {
      if (data.youtubeId === vid(2)) {
        state.beforeCreate = null;
        storeMovie(vid(2)); // another process inserted it meanwhile
        throw p2002(["youtubeId"]);
      }
    };
    const r = await syncSource("src1");
    expect(r.error).toBeUndefined();
    expect(r.added).toBe(2);
    expect(r.updated).toBe(1);
    expect(state.movies.filter((m) => m.youtubeId === vid(2))).toHaveLength(1);
    expect(state.movies.map((m) => m.youtubeId).sort()).toEqual(ids);
  });

  it("slug conflict retries with a slug embedding the video id", async () => {
    mockYouTube([vid(7)]);
    state.beforeCreate = (data) => {
      state.beforeCreate = null;
      storeMovie("otherVideo1", { slug: String(data.slug) }); // someone took the slug after the check
    };
    const r = await syncSource("src1");
    expect(r.added).toBe(1);
    const row = state.movies.find((m) => m.youtubeId === vid(7))!;
    expect(row.slug).toBe(`phim-${vid(7)}-${vid(7)}`);
  });
});

describe("syncSource — admin-hidden movies", () => {
  it("never flips a hiddenByAdmin movie back to ACTIVE", async () => {
    storeMovie(vid(1), { status: "HIDDEN", embeddable: false, hiddenByAdmin: true });
    storeMovie(vid(2), { status: "HIDDEN", embeddable: false }); // auto-hidden: recovers
    mockYouTube([vid(1), vid(2)]);
    await syncSource("src1");
    expect(state.movies.find((m) => m.youtubeId === vid(1))).toMatchObject({ status: "HIDDEN", embeddable: true, viewCount: 5 });
    expect(state.movies.find((m) => m.youtubeId === vid(2))).toMatchObject({ status: "ACTIVE" });
  });
});

describe("syncSource — AI_SERIES sources", () => {
  it("keeps short episodes, parses season/episode and guesses the series (AUTO, not confirmed)", async () => {
    state.source = { id: "src1", type: "PLAYLIST", youtubeId: "PLai", uploadsPlaylistId: null, lastSyncedAt: null, kind: "AI_SERIES", minDurationSec: null, numberingStyle: null };
    state.series = [{ id: "ser1", title: "Thiên Đạo Sụp Đổ", aliases: "[]" }];
    state.videoOverride = {
      [vid(0)]: { title: "PHẦN 5 - TẬP 9 | BẢN ĐẸP | Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo", duration: "PT32M37S" },
      [vid(1)]: { title: "P1-4 | 11,5 GIỜ THỎA MÃN | Tạp Dịch Ngũ Linh Căn - Lư Thần", duration: "PT11H14M" },
      [vid(2)]: { title: "Trailer", duration: "PT2M" },
    };
    mockYouTube([vid(0), vid(1), vid(2)]);

    const r = await syncSource("src1");
    expect(r.added).toBe(2);
    expect(r.skipped).toBe(1); // 2 minutes < 5-minute AI_SERIES default
    const ep = state.movies.find((m) => m.youtubeId === vid(0))!;
    expect(ep).toMatchObject({ videoKind: "EPISODE", seasonFrom: 5, episodeFrom: 9, seriesId: "ser1", seriesMatch: "AUTO", seriesGuessBy: "ALIAS" });
    const comp = state.movies.find((m) => m.youtubeId === vid(1))!;
    expect(comp).toMatchObject({ videoKind: "COMPILATION", seasonFrom: 1, seasonTo: 4, seriesMatch: null });
    expect(comp.seriesId).toBeUndefined();
    // GĐ2: the new episodes go to the AI guess (unmatched ones) and auto-confirm (matched series).
    expect(auto.aiGuessUnmatched).toHaveBeenCalledWith([ep.id, comp.id], state.series.map((s) => ({ id: s.id, title: s.title, aliases: [] })));
    expect(auto.autoConfirmSeries).toHaveBeenCalledWith(["ser1"]);
  });

  it("ordinary MOVIE sources keep the 40-minute rule and get no episode fields", async () => {
    state.videoOverride = { [vid(0)]: { title: "PHẦN 5 - TẬP 9 | X", duration: "PT32M" } };
    mockYouTube([vid(0)]);
    auto.autoConfirmSeries.mockClear();
    const r = await syncSource("src1");
    expect(r.added).toBe(0);
    expect(r.skipped).toBe(1);
    expect(auto.autoConfirmSeries).not.toHaveBeenCalled();
  });
});

describe("plan helpers", () => {
  it("planVideoFetch keeps all new ids and bounds refreshes", () => {
    const known = new Set(["a", "c", "d"]);
    expect(planVideoFetch(["a", "b", "c", "d", "e"], known, 1)).toEqual({ newIds: ["b", "e"], refreshIds: ["a"] });
  });
  it("uploadsPageIsSettled", () => {
    const e = (videoId: string, d: string | null): PlaylistEntry => ({ videoId, publishedAt: d ? new Date(d) : null });
    const cutoff = uploadsCutoff(new Date("2024-06-08"));
    expect(cutoff?.toISOString()).toBe("2024-06-01T00:00:00.000Z");
    expect(uploadsPageIsSettled([e("a", null), e("b", "2024-01-01")], new Set(["a"]), cutoff)).toBe(true);
    expect(uploadsPageIsSettled([e("a", null), e("b", "2024-06-05")], new Set(["a"]), cutoff)).toBe(false);
    expect(uploadsPageIsSettled([e("b", "2024-01-01")], new Set(), null)).toBe(false); // first sync reads everything
    expect(uploadsPageIsSettled([], new Set(), cutoff)).toBe(false);
  });
  it("uniqueViolationTarget reads meta.target in its various shapes", () => {
    expect(uniqueViolationTarget(p2002(["slug"]))).toBe("slug");
    expect(uniqueViolationTarget(p2002("Movie_slug_key"))).toBe("slug");
    expect(uniqueViolationTarget(p2002(["youtubeId"]))).toBe("youtubeId");
    expect(uniqueViolationTarget(p2002("Movie_youtubeId_key"))).toBe("youtubeId");
    expect(uniqueViolationTarget(p2002(undefined))).toBe("unknown");
    expect(uniqueViolationTarget(new Error("x"))).toBeNull();
  });
});
