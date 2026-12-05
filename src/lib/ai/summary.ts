// Vietnamese movie summaries via the Anthropic Messages API (plain fetch, no SDK). Optional feature.

const API_URL = "https://api.anthropic.com/v1/messages";
export const AI_SUMMARY_MODEL = "claude-haiku-5-5";
export const SUMMARY_MAX_TOKENS = 1500;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type SummaryInput = { title: string; description?: string | null; overview?: string | null; releaseYear?: number | null };

const SYSTEM_PROMPT =
  "Bạn là biên tập viên của một trang xem phim tiếng Việt. Viết tóm tắt nội dung phim bằng tiếng Việt, " +
  "2–3 câu, giọng văn tự nhiên, hấp dẫn, không tiết lộ kết thúc. Chỉ dựa trên thông tin được cung cấp, " +
  "không bịa thêm chi tiết. Bỏ qua link, hashtag, lời kêu gọi đăng ký kênh hay thông tin tài trợ. " +
  "Chỉ trả về đoạn tóm tắt, không tiêu đề, không markdown.";

/** Build the user prompt; long YouTube descriptions are truncated to keep the call cheap. */
export function buildSummaryPrompt(input: SummaryInput): string {
  const parts = [`Tên phim: ${input.title}`];
  if (input.releaseYear) parts.push(`Năm phát hành: ${input.releaseYear}`);
  if (input.overview?.trim()) parts.push(`Giới thiệu: ${input.overview.trim().slice(0, 1500)}`);
  if (input.description?.trim()) parts.push(`Mô tả trên YouTube: ${input.description.trim().slice(0, 2500)}`);
  return parts.join("\n");
}

/**
 * Returns a 2–3 sentence Vietnamese summary, or null when there is no key, nothing to summarize, or the
 * answer was not complete (see extractSummary) — null leaves aiSummary empty so the next run retries.
 * Throws on API errors (invalid key, rate limit...) with a readable message.
 */
export async function summarizeMovie(
  input: SummaryInput,
  apiKey: string,
  fetchImpl: FetchLike = (i, init) => fetch(i, init),
): Promise<string | null> {
  const key = apiKey.trim();
  if (!key) return null;
  if (!input.description?.trim() && !input.overview?.trim()) return null;

  const res = await fetchImpl(API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: AI_SUMMARY_MODEL,
      // Haiku 5.5 thinks adaptively and thinking tokens count against max_tokens: leave headroom, keep effort low.
      max_tokens: SUMMARY_MAX_TOKENS,
      output_config: { effort: "low" },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildSummaryPrompt(input) }],
    }),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      detail = body.error?.message ? `: ${body.error.message}` : "";
    } catch {
      /* ignore */
    }
    if (res.status === 401) throw new Error(`ANTHROPIC_API_KEY không hợp lệ${detail}`);
    if (res.status === 429) throw new Error(`Anthropic API giới hạn tần suất (429)${detail}`);
    throw new Error(`Lỗi Anthropic API ${res.status}${detail}`);
  }

  const data = (await res.json()) as { stop_reason?: string | null; content?: { type: string; text?: unknown }[] };
  return extractSummary(data);
}

/**
 * Accept only a complete answer: stop_reason "end_turn", text blocks only (thinking blocks ignored).
 * Anything else (max_tokens, refusal, empty) → null, so the movie is retried on the next enrich run.
 */
export function extractSummary(data: { stop_reason?: string | null; content?: { type: string; text?: unknown }[] }): string | null {
  if (data.stop_reason !== "end_turn") return null;
  const text = (data.content ?? [])
    .filter((b): b is { type: "text"; text: string } => b.type === "text" && typeof b.text === "string")
    .map((b) => b.text)
    .join("")
    .trim();
  return text || null;
}
