import { describe, expect, it, vi } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { buildVideoPrompt, formatCandidates, guessSeriesWithAI } from "@/lib/ai/series-match";

const candidates = [
  { id: "s2", title: "Tạp Dịch Ngũ Linh Căn", aliases: [] },
  { id: "s1", title: "Thiên Đạo Sụp Đổ", aliases: ["Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo"] },
];
const video = { title: "Phàm nhân nghịch thiên tu đạo tập 12", channelTitle: "Kênh A" };

function fakeClient(impl: (params: unknown) => unknown) {
  const parse = vi.fn(async (params: unknown) => impl(params));
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

describe("series match prompt", () => {
  it("lists candidates in a stable order with aliases", () => {
    expect(formatCandidates(candidates)).toBe(
      "- s1: Thiên Đạo Sụp Đổ (tên khác: Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo)\n- s2: Tạp Dịch Ngũ Linh Căn",
    );
  });

  it("includes a trimmed description only when present", () => {
    expect(buildVideoPrompt(video)).not.toContain("Mô tả");
    expect(buildVideoPrompt({ ...video, description: "x".repeat(900) })).toContain("x".repeat(600));
    expect(buildVideoPrompt({ ...video, description: "x".repeat(900) })).not.toContain("x".repeat(601));
  });
});

describe("guessSeriesWithAI", () => {
  it("returns the parsed answer and caches the candidate list", async () => {
    const { client, parse } = fakeClient(() => ({ stop_reason: "end_turn", parsed_output: { seriesId: "s1", confidence: "high" } }));
    await expect(guessSeriesWithAI(client, video, candidates)).resolves.toEqual({ seriesId: "s1", confidence: "high" });
    const params = parse.mock.calls[0][0] as { model: string; system: { cache_control?: unknown }[] };
    expect(params.model).toBe("claude-haiku-5-5");
    expect(params.system.at(-1)?.cache_control).toEqual({ type: "ephemeral" });
  });

  it("returns null for 'none', incomplete answers, API errors and no candidates", async () => {
    const none = fakeClient(() => ({ stop_reason: "end_turn", parsed_output: { seriesId: "none", confidence: "low" } }));
    await expect(guessSeriesWithAI(none.client, video, candidates)).resolves.toBeNull();

    const cut = fakeClient(() => ({ stop_reason: "max_tokens", parsed_output: null }));
    await expect(guessSeriesWithAI(cut.client, video, candidates)).resolves.toBeNull();

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failing = fakeClient(() => {
      throw new Error("network down");
    });
    await expect(guessSeriesWithAI(failing.client, video, candidates)).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();

    const empty = fakeClient(() => ({}));
    await expect(guessSeriesWithAI(empty.client, video, [])).resolves.toBeNull();
    expect(empty.parse).not.toHaveBeenCalled();
  });
});
