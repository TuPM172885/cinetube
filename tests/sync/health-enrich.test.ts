import { describe, expect, it, vi } from "vitest";
import { decideHealth, wasAutoFlagged } from "@/lib/sync/health";
import { genresForTmdbIds } from "@/lib/sync/genres";
import { checkCronAuth, isCronSecretConfigured } from "@/lib/sync/cron-auth";
import { cleanTitleForSearch, createTmdbClient } from "@/lib/tmdb";
import { extractSummary, summarizeMovie, AI_SUMMARY_MODEL } from "@/lib/ai/summary";
import type { VideoFields, VideoVerdict } from "@/lib/youtube";

const fields = (o: Partial<VideoFields> = {}): VideoFields => ({
  youtubeId: "abcdefghijk",
  title: "T",
  description: "",
  thumbnailUrl: "x",
  durationSec: 6000,
  publishedAt: new Date(0),
  channelId: "UC",
  channelTitle: "C",
  viewCount: 1,
  embeddable: true,
  blockedRegions: "[]",
  ...o,
});
const ok: VideoVerdict = { ok: true, fields: fields() };
const active = { status: "ACTIVE", embeddable: true, blockedRegions: "[]" };

describe("decideHealth", () => {
  it("keeps a healthy active movie active", () => {
    expect(decideHealth(active, ok, "VN")).toMatchObject({ status: "ACTIVE", change: null });
  });
  it("removes deleted videos", () => {
    expect(decideHealth(active, { ok: false, reason: "NOT_FOUND", fields: null }, "VN")).toMatchObject({
      status: "REMOVED",
      embeddable: false,
      change: "hidden",
    });
  });
  it("hides private / non-embeddable / region-blocked videos", () => {
    expect(decideHealth(active, { ok: false, reason: "PRIVATE", fields: fields() }, "VN")).toMatchObject({ status: "HIDDEN", embeddable: false, change: "hidden" });
    expect(decideHealth(active, { ok: false, reason: "NOT_EMBEDDABLE", fields: fields({ embeddable: false }) }, "VN")).toMatchObject({ status: "HIDDEN", change: "hidden" });
    const rb = decideHealth(active, { ok: false, reason: "REGION_BLOCKED", fields: fields({ blockedRegions: '["VN"]' }) }, "VN");
    expect(rb).toMatchObject({ status: "HIDDEN", embeddable: true, blockedRegions: '["VN"]', change: "hidden" });
  });
  it("does not hide stored movies for catalog-only rules (too short, live)", () => {
    expect(decideHealth(active, { ok: false, reason: "TOO_SHORT", fields: fields({ durationSec: 60 }) }, "VN").status).toBe("ACTIVE");
  });
  it("restores auto-hidden movies when they recover", () => {
    for (const prev of [
      { status: "HIDDEN", embeddable: false, blockedRegions: "[]" },
      { status: "HIDDEN", embeddable: true, blockedRegions: '["VN"]' },
      { status: "REMOVED", embeddable: false, blockedRegions: "[]" },
    ]) {
      expect(decideHealth(prev, ok, "VN")).toMatchObject({ status: "ACTIVE", embeddable: true, change: "recovered" });
    }
  });
  it("never un-hides a movie an admin hid by hand", () => {
    const manual = { status: "HIDDEN", embeddable: true, blockedRegions: '["US"]' };
    expect(wasAutoFlagged(manual, "VN")).toBe(false);
    expect(decideHealth(manual, ok, "VN")).toMatchObject({ status: "HIDDEN", change: null });
  });
  it("never changes the status of a movie flagged hiddenByAdmin, but still refreshes flags", () => {
    // Looks auto-flagged (not embeddable) but the admin hid it: must stay hidden when the video recovers.
    const adminHidden = { status: "HIDDEN", embeddable: false, blockedRegions: "[]", hiddenByAdmin: true };
    expect(wasAutoFlagged(adminHidden, "VN")).toBe(false);
    expect(decideHealth(adminHidden, ok, "VN")).toMatchObject({ status: "HIDDEN", embeddable: true, change: null });
    // Breaks on YouTube: flags updated, status untouched, not counted as an auto-hide.
    const gone = decideHealth(adminHidden, { ok: false, reason: "NOT_FOUND", fields: null }, "VN");
    expect(gone).toMatchObject({ status: "HIDDEN", embeddable: false, change: null });
    const rb = decideHealth({ ...adminHidden, embeddable: true }, { ok: false, reason: "REGION_BLOCKED", fields: fields({ blockedRegions: '["VN"]' }) }, "VN");
    expect(rb).toMatchObject({ status: "HIDDEN", blockedRegions: '["VN"]', change: null });
    expect(wasAutoFlagged({ status: "REMOVED", embeddable: false, blockedRegions: "[]", hiddenByAdmin: true }, "VN")).toBe(false);
  });
});

describe("genres / tmdb helpers", () => {
  it("maps TMDB genre ids to Vietnamese genres", () => {
    expect(genresForTmdbIds([16, 35, 16, 999]).map((g) => g.name)).toEqual(["Hoạt hình", "Hài"]);
  });
  it("cleans YouTube titles before searching", () => {
    expect(cleanTitleForSearch("Sintel - Open Movie by Blender Foundation")).toEqual({ query: "Sintel", year: null });
    expect(cleanTitleForSearch("Elephants Dream [HD] | FULL MOVIE Short film (2006)")).toEqual({ query: "Elephants Dream", year: 2006 });
    expect(cleanTitleForSearch("Tears of Steel in 4k - Official Blender Foundation release").query).toBe("Tears of Steel in");
  });
  it("picks the matching TMDB result and builds image URLs", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const u = new URL(url);
      expect(u.searchParams.get("api_key")).toBe("k");
      return new Response(
        JSON.stringify({
          results: [
            { id: 1, title: "Bunny Tales", release_date: "2008-01-01", popularity: 99, genre_ids: [35] },
            { id: 10378, title: "Big Buck Bunny", release_date: "2008-05-30", overview: "Thỏ khổng lồ", poster_path: "/p.jpg", backdrop_path: "/b.jpg", vote_average: 6.43, vote_count: 900, genre_ids: [16, 35] },
          ],
        }),
      );
    });
    const m = await createTmdbClient("k", fetchMock).searchMovie("Big Buck Bunny", 2008);
    expect(m).toMatchObject({
      tmdbId: 10378,
      posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
      backdropUrl: "https://image.tmdb.org/t/p/w1280/b.jpg",
      rating: 6.4,
      releaseYear: 2008,
      genreIds: [16, 35],
    });
  });
  it("returns null when no title matches", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ results: [{ id: 5, title: "Something Else", release_date: "2008-01-01" }] })));
    expect(await createTmdbClient("k", fetchMock).searchMovie("Big Buck Bunny", 2008)).toBeNull();
  });
  it("uses Bearer auth for v4 tokens", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer eyJabc");
      return new Response(JSON.stringify({ results: [] }));
    });
    await createTmdbClient("eyJabc", fetchMock).searchMovie("X");
  });
});

describe("summarizeMovie (mocked fetch)", () => {
  it("returns null without key or without text, without calling the API", async () => {
    const fetchMock = vi.fn();
    expect(await summarizeMovie({ title: "A", description: "B" }, "", fetchMock)).toBeNull();
    expect(await summarizeMovie({ title: "A", description: "  " }, "key", fetchMock)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("calls the Messages API with the right headers and model", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("https://api.anthropic.com/v1/messages");
      const h = init!.headers as Record<string, string>;
      expect(h["x-api-key"]).toBe("sk-test");
      expect(h["anthropic-version"]).toBe("2023-06-01");
      const body = JSON.parse(String(init!.body));
      expect(body.model).toBe(AI_SUMMARY_MODEL);
      expect(body.model).toBe("claude-haiku-5-5");
      expect(body.messages[0].content).toContain("Sintel");
      expect(body.max_tokens).toBe(1500);
      expect(body.output_config).toEqual({ effort: "low" });
      return new Response(
        JSON.stringify({
          stop_reason: "end_turn",
          content: [
            { type: "thinking", thinking: "", signature: "sig" },
            { type: "text", text: " Một cô gái đi tìm rồng. " },
          ],
        }),
      );
    });
    expect(await summarizeMovie({ title: "Sintel", description: "A girl and a dragon" }, "sk-test", fetchMock)).toBe("Một cô gái đi tìm rồng.");
  });
  it("returns null (retry later) when the answer is truncated or refused", async () => {
    for (const stop_reason of ["max_tokens", "refusal", null]) {
      const fetchMock = vi.fn(async () => new Response(JSON.stringify({ stop_reason, content: [{ type: "text", text: "Một cô gái đi tìm" }] })));
      expect(await summarizeMovie({ title: "A", description: "B" }, "k", fetchMock)).toBeNull();
    }
  });
  it("extractSummary keeps only text blocks of a complete answer", () => {
    expect(extractSummary({ stop_reason: "end_turn", content: [{ type: "thinking" }, { type: "text", text: "A" }, { type: "text", text: "B" }] })).toBe("AB");
    expect(extractSummary({ stop_reason: "end_turn", content: [{ type: "thinking", text: "x" } as never] })).toBeNull();
    expect(extractSummary({ stop_reason: "end_turn", content: [{ type: "text", text: "   " }] })).toBeNull();
  });
  it("throws a readable error on 401", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: { message: "invalid x-api-key" } }), { status: 401 }));
    await expect(summarizeMovie({ title: "A", description: "B" }, "bad", fetchMock)).rejects.toThrow(/ANTHROPIC_API_KEY/);
  });
});

const SECRET = "s3cret-0123456789abcdef";
describe("checkCronAuth", () => {
  it("is disabled without a secret", () => {
    expect(checkCronAuth("Bearer x", "")?.status).toBe(503);
    expect(checkCronAuth("Bearer x", "   ")?.status).toBe(503);
  });
  it("treats placeholder or short secrets as not configured", () => {
    expect(checkCronAuth("Bearer change-me", "change-me")?.status).toBe(503);
    expect(checkCronAuth("Bearer s3cret", "s3cret")?.status).toBe(503);
    expect(checkCronAuth("Bearer 123456789012345", "123456789012345")?.status).toBe(503); // 15 chars
    expect(checkCronAuth("Bearer 1234567890123456", "1234567890123456")).toBeNull(); // 16 chars
    expect(isCronSecretConfigured("  change-me  ")).toBe(false);
  });
  it("rejects missing or wrong tokens", () => {
    expect(checkCronAuth(null, SECRET)?.status).toBe(401);
    expect(checkCronAuth("Bearer nope", SECRET)?.status).toBe(401);
    expect(checkCronAuth(SECRET, SECRET)?.status).toBe(401);
  });
  it("accepts the right token", () => {
    expect(checkCronAuth(`Bearer ${SECRET}`, SECRET)).toBeNull();
    expect(checkCronAuth(`bearer  ${SECRET} `, SECRET)).toBeNull();
  });
});
