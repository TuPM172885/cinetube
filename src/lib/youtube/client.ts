// Minimal YouTube Data API v3 client (global fetch). Deliberately never uses search.list (100 units/call):
// everything goes through channels.list / playlists.list / playlistItems.list / videos.list (1 unit each).

const API_BASE = "https://www.googleapis.com/youtube/v3";

export type YouTubeErrorCode =
  | "NO_KEY"
  | "QUOTA_EXCEEDED"
  | "KEY_INVALID"
  | "ACCESS_DENIED"
  | "NOT_FOUND"
  | "NETWORK"
  | "HTTP";

export class YouTubeApiError extends Error {
  constructor(
    public readonly code: YouTubeErrorCode,
    message: string,
    public readonly status?: number,
    public readonly reason?: string,
  ) {
    super(message);
    this.name = "YouTubeApiError";
  }
}

export type YtThumbnails = Partial<Record<"default" | "medium" | "high" | "standard" | "maxres", { url: string }>>;

export type YtChannel = {
  id: string;
  snippet?: { title: string; description?: string; customUrl?: string; thumbnails?: YtThumbnails };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
};

export type YtPlaylist = {
  id: string;
  snippet?: { title: string; channelId: string; channelTitle?: string; thumbnails?: YtThumbnails };
};

export type YtPlaylistItem = {
  snippet?: { resourceId?: { kind?: string; videoId?: string } };
  contentDetails?: { videoId?: string; videoPublishedAt?: string };
};

/** One playlist entry: the video id and (when YouTube reports it) the video's publish time. */
export type PlaylistEntry = { videoId: string; publishedAt: Date | null };

export type PlaylistPage = { videoIds: string[]; entries: PlaylistEntry[]; nextPageToken?: string };

export type PlaylistScan = {
  /** Unique video ids in playlist order. */
  ids: string[];
  /** True when the scan hit `max` while the playlist still had more items. */
  truncated: boolean;
  /** True when `stopAfterPage` ended the scan before the last page. */
  stoppedEarly: boolean;
  pages: number;
};

export type ScanPlaylistOptions = {
  /** Hard cap on unique ids collected. */
  max: number;
  /** Called after each page that has a successor; return true to stop paging (newest-first early stop). */
  stopAfterPage?: (page: PlaylistPage) => boolean | Promise<boolean>;
};

export type YtVideo = {
  id: string;
  snippet?: {
    publishedAt: string;
    channelId: string;
    channelTitle: string;
    title: string;
    description?: string;
    thumbnails?: YtThumbnails;
    liveBroadcastContent?: "none" | "live" | "upcoming" | string;
  };
  contentDetails?: {
    duration?: string;
    regionRestriction?: { allowed?: string[]; blocked?: string[] };
  };
  status?: { privacyStatus?: "public" | "unlisted" | "private" | string; embeddable?: boolean; uploadStatus?: string };
  statistics?: { viewCount?: string };
};

type ListResponse<T> = { items?: T[]; nextPageToken?: string };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type YouTubeClient = ReturnType<typeof createYouTubeClient>;

/** Largest thumbnail available, falling back to the predictable i.ytimg.com URL for videos. */
export function bestThumbnail(thumbs: YtThumbnails | undefined, videoId?: string): string {
  const t = thumbs?.maxres ?? thumbs?.standard ?? thumbs?.high ?? thumbs?.medium ?? thumbs?.default;
  if (t?.url) return t.url;
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";
}

export function createYouTubeClient(apiKey: string, fetchImpl: FetchLike = (i, init) => fetch(i, init)) {
  const key = apiKey.trim();

  async function call<T>(endpoint: string, params: Record<string, string | number | undefined>): Promise<T> {
    if (!key) throw new YouTubeApiError("NO_KEY", "Chưa cấu hình YOUTUBE_API_KEY (đang ở chế độ demo).");
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
    qs.set("key", key);

    let res: Response;
    try {
      res = await fetchImpl(`${API_BASE}/${endpoint}?${qs}`, { headers: { Accept: "application/json" } });
    } catch (e) {
      throw new YouTubeApiError("NETWORK", `Không kết nối được YouTube API: ${(e as Error).message}`);
    }
    if (res.ok) return (await res.json()) as T;
    throw await toApiError(res, endpoint);
  }

  /** Each id-based list call accepts at most 50 ids. */
  async function listByIds<T>(endpoint: string, part: string, ids: string[]): Promise<T[]> {
    const out: T[] = [];
    const unique = [...new Set(ids.filter(Boolean))];
    for (let i = 0; i < unique.length; i += 50) {
      const chunk = unique.slice(i, i + 50);
      const data = await call<ListResponse<T>>(endpoint, { part, id: chunk.join(","), maxResults: 50 });
      out.push(...(data.items ?? []));
    }
    return out;
  }

  /** One page (≤50) of video ids from a playlist. */
  async function listPlaylistPage(
    playlistId: string,
    pageToken?: string,
  ): Promise<PlaylistPage> {
    const data = await call<ListResponse<YtPlaylistItem>>("playlistItems", {
      part: "contentDetails",
      playlistId,
      maxResults: 50,
      pageToken,
    });
    const entries: PlaylistEntry[] = [];
    for (const it of data.items ?? []) {
      const videoId = it.contentDetails?.videoId ?? it.snippet?.resourceId?.videoId;
      if (!videoId) continue;
      const t = it.contentDetails?.videoPublishedAt ? new Date(it.contentDetails.videoPublishedAt) : null;
      entries.push({ videoId, publishedAt: t && !Number.isNaN(t.getTime()) ? t : null });
    }
    return { videoIds: entries.map((e) => e.videoId), entries, nextPageToken: data.nextPageToken };
  }

  /** Page through a playlist collecting ids only (1 quota unit per 50 items), up to `max` unique ids. */
  async function scanPlaylist(playlistId: string, options: ScanPlaylistOptions): Promise<PlaylistScan> {
    const max = Math.max(1, Math.floor(options.max));
    const seen = new Set<string>();
    // Raw items (duplicates included) count against the cap, so paging always terminates.
    let scanned = 0;
    let token: string | undefined;
    let pages = 0;
    let truncated = false;
    let stoppedEarly = false;
    do {
      const page = await listPlaylistPage(playlistId, token);
      pages++;
      token = page.nextPageToken;
      for (const id of page.videoIds) {
        if (scanned >= max) {
          truncated = true;
          break;
        }
        scanned++;
        seen.add(id);
      }
      if (scanned >= max && token) truncated = true;
      if (truncated) break;
      if (token && options.stopAfterPage && (await options.stopAfterPage(page))) {
        stoppedEarly = true;
        break;
      }
    } while (token);
    return { ids: [...seen], truncated, stoppedEarly, pages };
  }

  return {
    /** Look up one channel by id, @handle or legacy username. Returns null when it does not exist. */
    async getChannel(by: { id: string } | { handle: string } | { username: string }): Promise<YtChannel | null> {
      const params: Record<string, string> = { part: "snippet,contentDetails" };
      if ("id" in by) params.id = by.id;
      else if ("handle" in by) params.forHandle = by.handle.startsWith("@") ? by.handle : `@${by.handle}`;
      else params.forUsername = by.username;
      const data = await call<ListResponse<YtChannel>>("channels", params);
      return data.items?.[0] ?? null;
    },

    async getPlaylist(playlistId: string): Promise<YtPlaylist | null> {
      const data = await call<ListResponse<YtPlaylist>>("playlists", { part: "snippet", id: playlistId });
      return data.items?.[0] ?? null;
    },

    listPlaylistPage,
    scanPlaylist,

    /** Unique video ids of a playlist (newest-first for uploads playlists), capped at `max`. */
    async listPlaylistVideoIds(playlistId: string, max = 1000): Promise<string[]> {
      return (await scanPlaylist(playlistId, { max })).ids;
    },

    /** Full details for any number of videos (batched by 50). Missing (deleted/private-to-others) ids are simply absent. */
    getVideos(videoIds: string[]): Promise<YtVideo[]> {
      return listByIds<YtVideo>("videos", "snippet,contentDetails,status,statistics", videoIds);
    },
  };
}

async function toApiError(res: Response, endpoint: string): Promise<YouTubeApiError> {
  let message = "";
  let reason = "";
  try {
    const body = (await res.json()) as {
      error?: { message?: string; errors?: { reason?: string }[]; details?: { reason?: string }[] };
    };
    message = body.error?.message ?? "";
    reason = body.error?.errors?.[0]?.reason ?? body.error?.details?.[0]?.reason ?? "";
  } catch {
    /* non-JSON body */
  }
  const r = reason.toLowerCase();
  const m = message.toLowerCase();
  const detail = message ? ` (${message})` : "";

  if (r === "quotaexceeded" || r === "dailylimitexceeded" || r === "ratelimitexceeded" || r === "userratelimitexceeded" || res.status === 429) {
    return new YouTubeApiError("QUOTA_EXCEEDED", "Đã hết quota YouTube Data API hôm nay — thử lại sau (quota reset lúc 0h giờ Thái Bình Dương).", res.status, reason);
  }
  if (r === "keyinvalid" || r === "api_key_invalid" || m.includes("api key not valid") || m.includes("api key expired")) {
    return new YouTubeApiError("KEY_INVALID", "YOUTUBE_API_KEY không hợp lệ hoặc đã hết hạn.", res.status, reason);
  }
  if (res.status === 404 || r.endsWith("notfound")) {
    return new YouTubeApiError("NOT_FOUND", `Không tìm thấy trên YouTube (${endpoint})${detail}.`, res.status, reason);
  }
  if (res.status === 403) {
    const hint =
      r === "accessnotconfigured" || m.includes("has not been used") || m.includes("disabled")
        ? " Hãy bật \"YouTube Data API v3\" cho project Google Cloud của key."
        : "";
    return new YouTubeApiError("ACCESS_DENIED", `YouTube API từ chối truy cập${detail}.${hint}`, res.status, reason);
  }
  return new YouTubeApiError("HTTP", `Lỗi YouTube API ${res.status} khi gọi ${endpoint}${detail}.`, res.status, reason);
}
