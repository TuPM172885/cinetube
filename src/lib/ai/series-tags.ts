// Ask Claude Haiku for the "world" label of a series when its titles hold none of the label keywords.
// The answer is picked from the fixed list (never a new label); unsure → no label.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { WORLD_TAGS } from "@/lib/series/tags";

export const AI_SERIES_TAG_MODEL = "claude-haiku-5-5";
/** Haiku 5.5 thinks adaptively and thinking counts against max_tokens: leave room, keep effort low. */
export const SERIES_TAG_MAX_TOKENS = 1500;
const NONE = "none";

const SYSTEM_PROMPT =
  "Bạn phân loại phim hoạt hình AI lồng tiếng Việt (truyện tu tiên, hệ thống, xuyên không…) theo bối cảnh câu chuyện. " +
  "Cho tên bộ phim và tiêu đề vài video, hãy chọn MỘT bối cảnh phù hợp nhất trong danh sách. " +
  `Nếu tiêu đề không đủ để biết, trả "${NONE}".\n\nDanh sách bối cảnh:\n` +
  WORLD_TAGS.map((t) => `- ${t.slug}: ${t.name}`).join("\n");

export type SeriesForTag = { title: string; aliases: string[]; videoTitles: string[]; description?: string };

export function buildTagPrompt(s: SeriesForTag): string {
  const parts = [`Tên bộ: ${s.title}`];
  if (s.aliases.length) parts.push(`Tên khác: ${s.aliases.slice(0, 5).join("; ")}`);
  if (s.videoTitles.length) parts.push(`Tiêu đề video:\n${s.videoTitles.slice(0, 5).map((t) => `- ${t}`).join("\n")}`);
  const desc = s.description?.trim();
  if (desc) parts.push(`Mô tả (rút gọn): ${desc.slice(0, 500)}`);
  return parts.join("\n");
}

/** A world label slug, or null (unsure, refused, incomplete, or the API failed — logged, never thrown). */
export async function guessWorldTagWithAI(client: Anthropic, series: SeriesForTag): Promise<string | null> {
  const Answer = z.object({ world: z.enum([NONE, ...WORLD_TAGS.map((t) => t.slug)] as [string, ...string[]]) });
  let response;
  try {
    response = await client.messages.parse({
      model: AI_SERIES_TAG_MODEL,
      max_tokens: SERIES_TAG_MAX_TOKENS,
      output_config: { effort: "low", format: zodOutputFormat(Answer) },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: buildTagPrompt(series) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.warn(`[ai-tags] Lỗi Anthropic API ${e.status}: ${e.message}`);
    else console.warn("[ai-tags] Không gọi được Anthropic API:", e);
    return null;
  }
  if (response.stop_reason !== "end_turn") return null;
  const world = response.parsed_output?.world;
  return world && world !== NONE ? world : null;
}
