// Ask Claude Haiku which known series a video title belongs to, when title/alias matching found none.
// The answer is only a suggestion (seriesMatch AUTO, seriesGuessBy AI): it always waits for an admin.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { SeriesCandidate } from "@/lib/series/parse";

export const AI_SERIES_MATCH_MODEL = "claude-haiku-5-5";
/** Haiku 5.5 thinks adaptively and thinking counts against max_tokens: leave room, keep effort low. */
export const SERIES_MATCH_MAX_TOKENS = 2000;
const NONE = "none";

const SYSTEM_PROMPT =
  "Bạn giúp một trang web gom các tập phim hoạt hình AI (tu tiên, hệ thống…) từ nhiều kênh YouTube lồng tiếng Việt. " +
  "Các kênh khác nhau thường đặt tên khác nhau cho cùng một bộ phim, kèm số phần/mùa/tập, thời lượng và nhãn quảng cáo. " +
  "Cho tiêu đề một video và danh sách bộ phim đã biết (mã, tên chuẩn, các tên khác), hãy chọn mã bộ phim mà video thuộc về. " +
  `Chỉ chọn khi tên nhân vật/cốt truyện trong tiêu đề khớp rõ ràng với một bộ; nếu không chắc hoặc không bộ nào khớp, trả "${NONE}". ` +
  'Đặt confidence là "high" chỉ khi gần như chắc chắn.';

export type VideoForMatch = { title: string; channelTitle: string; description?: string | null };
export type SeriesGuess = { seriesId: string; confidence: "high" | "low" };

/** The candidate list as prompt text (stable order so the prefix can be cached between calls). */
export function formatCandidates(candidates: SeriesCandidate[]): string {
  return [...candidates]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((c) => `- ${c.id}: ${c.title}${c.aliases.length ? ` (tên khác: ${c.aliases.join("; ")})` : ""}`)
    .join("\n");
}

export function buildVideoPrompt(video: VideoForMatch): string {
  const parts = [`Kênh: ${video.channelTitle}`, `Tiêu đề video: ${video.title}`];
  const desc = video.description?.trim();
  if (desc) parts.push(`Mô tả (rút gọn): ${desc.slice(0, 600)}`);
  return parts.join("\n");
}

/**
 * Returns the guessed series, or null when there is no candidate, the model is unsure / says none,
 * the answer is incomplete or refused, or the API call fails (logged; a sync is never aborted by it).
 */
export async function guessSeriesWithAI(
  client: Anthropic,
  video: VideoForMatch,
  candidates: SeriesCandidate[],
): Promise<SeriesGuess | null> {
  if (candidates.length === 0) return null;
  const ids = candidates.map((c) => c.id);
  const Answer = z.object({
    seriesId: z.enum([NONE, ...ids] as [string, ...string[]]),
    confidence: z.enum(["high", "low"]),
  });

  let response;
  try {
    response = await client.messages.parse({
      model: AI_SERIES_MATCH_MODEL,
      max_tokens: SERIES_MATCH_MAX_TOKENS,
      output_config: { effort: "low", format: zodOutputFormat(Answer) },
      system: [
        { type: "text", text: SYSTEM_PROMPT },
        // Same list for every video of a sync: cache it.
        { type: "text", text: `Danh sách bộ phim:\n${formatCandidates(candidates)}`, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: buildVideoPrompt(video) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) console.warn("[ai-series] ANTHROPIC_API_KEY không hợp lệ.");
    else if (e instanceof Anthropic.RateLimitError) console.warn("[ai-series] Anthropic API giới hạn tần suất (429).");
    else if (e instanceof Anthropic.APIError) console.warn(`[ai-series] Lỗi Anthropic API ${e.status}: ${e.message}`);
    else console.warn("[ai-series] Không gọi được Anthropic API:", e);
    return null;
  }

  if (response.stop_reason !== "end_turn") return null; // max_tokens, refusal…
  const answer = response.parsed_output;
  if (!answer || answer.seriesId === NONE) return null;
  return { seriesId: answer.seriesId, confidence: answer.confidence };
}
