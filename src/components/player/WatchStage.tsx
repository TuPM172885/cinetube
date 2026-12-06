"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ShareIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import { DIM_AFTER_MS, getPrefs, getServerPrefs, setPref, subscribePrefs, type WatchPrefs } from "./watch-prefs";

type WatchCtx = {
  prefs: WatchPrefs;
  theater: boolean;
  setTheater: (v: boolean) => void;
  /** Page around the player is dimmed (auto-dim kicked in while playing). */
  dimmed: boolean;
  /** Playback started and has not ended (pauses included): phones in landscape then fill the screen with the player. */
  engaged: boolean;
  /** Called by the player on PLAYING / PAUSED / ENDED (ENDED and errors pass "ended"). */
  setPlaying: (v: boolean | "ended") => void;
};
const Ctx = createContext<WatchCtx>({
  prefs: getServerPrefs(),
  theater: false,
  setTheater: () => {},
  dimmed: false,
  engaged: false,
  setPlaying: () => {},
});

export function useWatch(): WatchCtx {
  return useContext(Ctx);
}

/** Interactions on the page (outside the cross-origin iframe) that bring the lights back up. */
const WAKE_EVENTS = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart"] as const;

/**
 * Holds the watch page's viewing state: theater mode and auto-dim. Escape leaves theater mode and
 * undims. Preferences persist per device.
 */
export function WatchProvider({ children }: { children: ReactNode }) {
  const prefs = useSyncExternalStore(subscribePrefs, getPrefs, getServerPrefs);
  const theater = prefs.theater;
  const setTheater = (v: boolean) => setPref("theater", v);
  const [playing, setPlayingState] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const setPlaying = useCallback((v: boolean | "ended") => {
    setPlayingState(v === true);
    if (v === true) setEngaged(true);
    else if (v === "ended") setEngaged(false);
  }, []);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!playing || !prefs.autoDim) return;
    let timer = window.setTimeout(() => setIdle(true), DIM_AFTER_MS);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), DIM_AFTER_MS);
    };
    for (const e of WAKE_EVENTS) window.addEventListener(e, wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const e of WAKE_EVENTS) window.removeEventListener(e, wake);
      setIdle(false);
    };
  }, [playing, prefs.autoDim]);

  useEffect(() => {
    if (!theater) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPref("theater", false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [theater]);

  const dimmed = prefs.autoDim && playing && idle;
  return <Ctx.Provider value={{ prefs, theater, setTheater, dimmed, engaged, setPlaying }}>{children}</Ctx.Provider>;
}

/**
 * Wraps the player. Theater mode widens the frame; theater and auto-dim darken the rest of the page
 * with a backdrop BEHIND the frame — nothing is ever drawn over the YouTube iframe.
 */
export function TheaterFrame({ children }: { children: ReactNode }) {
  const { theater, setTheater, dimmed, engaged } = useWatch();
  const dark = theater || dimmed;
  return (
    <section
      aria-label="Trình phát video"
      data-theater={theater || undefined}
      data-dimmed={dimmed || undefined}
      // Phone turned sideways during playback: globals.css lets the frame fill the screen (see .landscape-fill).
      data-engaged={engaged || undefined}
      className={cx(
        "landscape-fill relative mx-auto transition-[max-width] duration-500 ease-cinema",
        // Phones/tablets: the player stays pinned at the top while the episode list scrolls under it.
        // Sits right under the sticky header; full-bleed below sm. The real iframe is pinned, nothing is layered over it.
        "max-md:sticky max-md:top-[calc(4rem+env(safe-area-inset-top))] max-md:z-30 max-md:bg-background max-sm:-mx-4",
        dark && "z-50 max-md:z-50",
        theater ? "max-w-[min(100%,calc((100svh-9rem)*16/9))]" : "max-w-6xl",
      )}
    >
      <div
        aria-hidden="true"
        onClick={() => theater && setTheater(false)}
        className={cx(
          "fixed inset-0 -z-10 bg-black/90 transition-opacity duration-700 ease-cinema",
          theater ? "backdrop-blur-sm" : "",
          dark ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      {children}
    </section>
  );
}

const theaterIcon = (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 12h12" strokeDasharray="2 2" />
  </svg>
);

const bulbIcon = (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" />
  </svg>
);

export function TheaterButton() {
  const { theater, setTheater } = useWatch();
  return (
    <Button
      variant={theater ? "primary" : "secondary"}
      aria-pressed={theater}
      onClick={() => setTheater(!theater)}
      // Theater mode means nothing on a phone (the player is already full width): desktop/tablet only,
      // but the exit button always shows (a preference saved earlier) and stays above the dark backdrop.
      className={theater ? "relative z-50" : "max-md:hidden"}
      icon={theaterIcon}
    >
      {theater ? "Thoát chế độ rạp" : "Chế độ rạp"}
    </Button>
  );
}

/** Toggle for auto-dim ("tắt đèn" a few seconds after playback starts). */
export function AutoDimButton() {
  const { prefs } = useWatch();
  return (
    <Button
      variant="secondary"
      aria-pressed={prefs.autoDim}
      onClick={() => setPref("autoDim", !prefs.autoDim)}
      icon={bulbIcon}
    >
      Tự tắt đèn: {prefs.autoDim ? "Bật" : "Tắt"}
    </Button>
  );
}

/** Web Share API when available (mobile), otherwise copy the link. */
export function ShareButton({ title }: { title: string }) {
  const { toast } = useToast();
  return (
    <Button
      variant="secondary"
      icon={<ShareIcon width={18} height={18} />}
      onClick={async () => {
        const url = window.location.href.split("#")[0];
        try {
          if (navigator.share) {
            await navigator.share({ title, url });
            return;
          }
          await navigator.clipboard.writeText(url);
          toast({ title: "Đã sao chép liên kết", tone: "success" });
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return; // user closed the share sheet
          toast({ title: "Không chia sẻ được", description: url, tone: "danger" });
        }
      }}
    >
      Chia sẻ
    </Button>
  );
}
