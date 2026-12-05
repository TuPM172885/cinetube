// Parse what an admin pastes into "add source": channel/playlist URLs, @handles or raw ids.

export type SourceInput =
  | { kind: "channel"; channelId: string }
  | { kind: "handle"; handle: string } // without the leading "@"
  | { kind: "username"; username: string } // legacy youtube.com/user/<name>
  | { kind: "playlist"; playlistId: string }
  | { kind: "video"; videoId: string }; // resolved to the video's channel

const CHANNEL_ID = /^UC[\w-]{22}$/;
const PLAYLIST_ID = /^(?:PL|UU|OL|FL|LL|RD|UL|PU)[\w-]{10,}$/;
const VIDEO_ID = /^[\w-]{11}$/;
const HANDLE = /^[\w.\-·]{3,30}$/u;

export class SourceInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourceInputError";
  }
}

const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);

/** Throws SourceInputError (Vietnamese, user-readable) when the input cannot be understood. */
export function parseSourceInput(raw: string): SourceInput {
  const input = (raw ?? "").trim();
  if (!input) throw new SourceInputError("Vui lòng nhập URL kênh/playlist YouTube hoặc ID.");

  // Bare ids / handles.
  if (input.startsWith("@")) {
    const handle = decodeURIComponent(input.slice(1));
    if (!HANDLE.test(handle)) throw new SourceInputError(`Handle YouTube không hợp lệ: ${input}`);
    return { kind: "handle", handle };
  }
  if (CHANNEL_ID.test(input)) return { kind: "channel", channelId: input };
  if (PLAYLIST_ID.test(input)) return { kind: "playlist", playlistId: input };

  const url = toUrl(input);
  if (!url) throw new SourceInputError(`Không nhận dạng được nguồn: "${input}". Hãy dán URL kênh (/channel/UC…, /@handle) hoặc URL playlist (?list=…).`);

  const host = url.hostname.toLowerCase();
  if (!YT_HOSTS.has(host)) throw new SourceInputError(`URL không phải của YouTube: ${url.hostname}`);

  const list = url.searchParams.get("list");
  if (list && PLAYLIST_ID.test(list)) return { kind: "playlist", playlistId: list };
  if (list) throw new SourceInputError(`ID playlist không hợp lệ: ${list}`);

  const parts = url.pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p));

  if (host === "youtu.be") {
    if (parts[0] && VIDEO_ID.test(parts[0])) return { kind: "video", videoId: parts[0] };
    throw new SourceInputError("URL youtu.be không chứa ID video hợp lệ.");
  }

  const [first, second] = parts;
  if (first?.startsWith("@")) {
    const handle = first.slice(1);
    if (HANDLE.test(handle)) return { kind: "handle", handle };
    throw new SourceInputError(`Handle YouTube không hợp lệ: ${first}`);
  }
  if (first === "channel" && second) {
    if (CHANNEL_ID.test(second)) return { kind: "channel", channelId: second };
    throw new SourceInputError(`ID kênh không hợp lệ: ${second} (phải bắt đầu bằng "UC").`);
  }
  if (first === "user" && second) return { kind: "username", username: second };
  if (first === "c" && second) {
    // Custom URLs can only be resolved with search.list (100 quota units) — not supported on purpose.
    throw new SourceInputError(
      `URL dạng /c/${second} không được hỗ trợ. Hãy mở kênh trên YouTube và dùng URL /@handle hoặc /channel/UC….`,
    );
  }
  if (first === "watch") {
    const v = url.searchParams.get("v");
    if (v && VIDEO_ID.test(v)) return { kind: "video", videoId: v };
  }
  if ((first === "shorts" || first === "embed" || first === "live") && second && VIDEO_ID.test(second)) {
    return { kind: "video", videoId: second };
  }
  throw new SourceInputError(`Không nhận dạng được nguồn từ URL: ${input}`);
}

function toUrl(input: string): URL | null {
  const withScheme = /^https?:\/\//i.test(input) ? input : /^(?:www\.|m\.)?youtu(?:be\.com|\.be)\//i.test(input) ? `https://${input}` : null;
  if (!withScheme) return null;
  try {
    return new URL(withScheme);
  } catch {
    return null;
  }
}
