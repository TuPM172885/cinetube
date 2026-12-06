"use client";
// Embedded YouTube player (IFrame Player API, privacy-enhanced host).
// - Never overlays or alters the YouTube UI; on a player error the iframe is replaced by a help panel.
// - When signed in, reports progress to POST /api/progress every 15s while playing, on pause,
//   on end, when leaving the page (sendBeacon) and on client-side navigation away (keepalive fetch).
import { useEffect, useRef, useState } from "react";
import { AlertIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { loadYouTubeApi, PLAYER_STATE, type YTPlayer } from "@/components/player/youtube-api";
import NextEpisodeCountdown, { type NextEpisode } from "@/components/player/NextEpisodeCountdown";
import { useWatch } from "@/components/player/WatchStage";

type Props = {
  youtubeId: string;
  movieId: string;
  /** Resume position in seconds. */
  startAt: number;
  loggedIn: boolean;
  /** Series episode to offer when this video ends (shown below the player, never over it). */
  next?: NextEpisode | null;
};

type PlayerError = number | "load";

const REPORT_INTERVAL_MS = 15_000;
const PROGRESS_ENDPOINT = "/api/progress";

export function playerErrorMessage(code: PlayerError): string {
  switch (code) {
    case 2:
      return "Mã video không hợp lệ nên không thể phát.";
    case 5:
      return "Trình duyệt của bạn không phát được video này. Hãy thử trình duyệt khác hoặc cập nhật trình duyệt.";
    case 100:
      return "Video đã bị xóa hoặc chuyển sang chế độ riêng tư trên YouTube.";
    case 101:
    case 150:
      return "Chủ sở hữu video không cho phép phát video này trên trang web khác.";
    case "load":
      return "Không tải được trình phát YouTube. Hãy kiểm tra kết nối mạng hoặc tạm tắt trình chặn quảng cáo rồi thử lại.";
    default:
      return "Video tạm thời không phát được. Vui lòng thử lại sau.";
  }
}

export default function YouTubePlayer({ youtubeId, movieId, startAt, loggedIn, next }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  /** Latest known position; used as the start point if the player is re-created (e.g. back navigation). */
  const positionRef = useRef(Math.max(0, Math.floor(startAt || 0)));
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<PlayerError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [ended, setEnded] = useState(false);
  /** Tells the watch stage when video is playing (drives auto-dim). Stable useState setter. */
  const { setPlaying } = useWatch();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let player: YTPlayer | null = null;
    let interval: number | undefined;
    let lastSent = -1;
    let authFailed = false;
    // Before the first PLAYING event getCurrentTime() is 0 (the `start` offset isn't applied yet),
    // so reporting then would overwrite the saved resume position. Only report once playback began.
    let hasPlayed = false;

    // YT.Player replaces its target element with an iframe, so give it a node React doesn't own.
    const target = document.createElement("div");
    host.appendChild(target);

    const snapshot = () => {
      if (!player) return null;
      try {
        const position = player.getCurrentTime();
        const duration = player.getDuration();
        if (!Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return null;
        return { position, duration };
      } catch {
        return null; // player not ready / already destroyed
      }
    };

    const report = (transport: "fetch" | "beacon", force = false) => {
      if (!hasPlayed) return;
      const snap = snapshot();
      if (!snap) return;
      positionRef.current = Math.floor(snap.position);
      if (!loggedIn || authFailed) return;

      const positionSec = Math.floor(snap.position);
      if (!force && positionSec === lastSent) return;
      lastSent = positionSec;

      const body = JSON.stringify({ movieId, positionSec, durationSec: Math.round(snap.duration) });
      if (transport === "beacon" && typeof navigator.sendBeacon === "function") {
        if (navigator.sendBeacon(PROGRESS_ENDPOINT, new Blob([body], { type: "application/json" }))) return;
      }
      fetch(PROGRESS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
        credentials: "same-origin",
      })
        .then((res) => {
          if (res.status === 401) authFailed = true; // session expired: stop trying
        })
        .catch(() => {
          /* offline etc. — the next tick will retry */
        });
    };

    const stopTicker = () => {
      if (interval !== undefined) window.clearInterval(interval);
      interval = undefined;
    };
    const startTicker = () => {
      if (interval === undefined) interval = window.setInterval(() => report("fetch"), REPORT_INTERVAL_MS);
    };

    const onPageHide = () => report("beacon", true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") report("beacon");
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            start: positionRef.current,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (!cancelled) setStatus("ready");
            },
            onStateChange: (e) => {
              switch (e.data) {
                case PLAYER_STATE.PLAYING:
                  hasPlayed = true;
                  setEnded(false);
                  setPlaying(true);
                  startTicker();
                  break;
                case PLAYER_STATE.PAUSED:
                  setPlaying(false);
                  stopTicker();
                  report("fetch");
                  break;
                case PLAYER_STATE.ENDED:
                  setPlaying("ended");
                  stopTicker();
                  report("fetch", true);
                  setEnded(true);
                  break;
              }
            },
            onError: (e) => {
              stopTicker();
              setPlaying("ended");
              if (cancelled) return;
              setError(e.data);
              setStatus("error");
            },
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setError("load");
        setStatus("error");
      });

    return () => {
      // Unmount or hidden by client navigation: save where we are, then tear down.
      report("fetch");
      cancelled = true;
      setPlaying("ended");
      stopTicker();
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
      try {
        player?.destroy();
      } catch {
        /* ignore */
      }
      player = null;
      host.replaceChildren();
    };
  }, [youtubeId, movieId, loggedIn, attempt, setPlaying]);

  const resumeAt = Math.max(0, Math.floor(startAt || 0));
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}${resumeAt > 0 ? `&t=${resumeAt}s` : ""}`;

  return (
    <>
    <div className="player-box relative aspect-video w-full overflow-hidden bg-black shadow-2xl sm:rounded-xl shadow-black/60 ring-1 ring-white/10">
      {status === "loading" ? (
        <div role="status" className="absolute inset-0 grid place-items-center text-sm text-white/60">
          <span className="flex items-center gap-3">
            <span className="size-5 animate-spin rounded-full border-2 border-white/20 border-t-accent" aria-hidden="true" />
            Đang tải trình phát…
          </span>
        </div>
      ) : null}

      {/* The iframe is injected here by the YouTube API and fills the 16:9 frame. */}
      <div ref={hostRef} className={`player-frame absolute inset-0 ${status === "error" ? "hidden" : ""}`} />

      {status === "error" && error !== null ? (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-surface-2 to-black p-6 text-center"
        >
          <span className="grid size-12 place-items-center rounded-full bg-danger/15 text-danger">
            <AlertIcon width={24} height={24} />
          </span>
          <div className="max-w-md space-y-1">
            <p className="text-base font-semibold text-white sm:text-lg">Không thể phát video tại đây</p>
            <p className="text-sm text-white/70">{playerErrorMessage(error)}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-black transition hover:bg-accent-strong"
            >
              Xem trên YouTube
              <ExternalLinkIcon width={16} height={16} />
              <span className="sr-only">(mở thẻ mới)</span>
            </a>
            {error === "load" ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
                className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Thử lại
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
    {ended && next ? <NextEpisodeCountdown {...next} onCancel={() => setEnded(false)} /> : null}
    </>
  );
}
