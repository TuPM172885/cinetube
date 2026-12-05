"use client";
// Shown BELOW the player when a series episode ends: counts down, then opens the next episode.
// It never covers the YouTube iframe. "Tự chuyển tập" can be turned off per device.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/Icons";
import { useWatch } from "./WatchStage";
import { setPref } from "./watch-prefs";

export const AUTOPLAY_SECONDS = 10;

export type NextEpisode = { href: string; label: string; thumbnailUrl?: string };

export default function NextEpisodeCountdown({ href, label, thumbnailUrl, onCancel }: NextEpisode & { onCancel: () => void }) {
  const router = useRouter();
  const { prefs } = useWatch();
  const [left, setLeft] = useState(AUTOPLAY_SECONDS);
  const counting = prefs.autoNext;

  useEffect(() => {
    if (!counting) return;
    if (left <= 0) {
      router.push(href);
      return;
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [counting, left, href, router]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-3 flex animate-slide-up flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnailUrl} alt="" className="aspect-video w-28 shrink-0 rounded-lg object-cover ring-1 ring-line" />
        ) : null}
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Tập tiếp theo</p>
          <p className="truncate font-semibold text-foreground">{label}</p>
          <p className="text-xs text-muted tabular-nums">
            {counting ? `Tự chuyển sau ${Math.max(0, left)} giây` : "Đã tắt tự chuyển tập"}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-11 cursor-pointer items-center gap-2 px-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={prefs.autoNext}
            onChange={(e) => setPref("autoNext", e.target.checked)}
            className="size-4 accent-[var(--color-accent)]"
          />
          Tự chuyển tập
        </label>
        <button type="button" onClick={onCancel} className={buttonClasses({ variant: "ghost" })}>
          Đóng
        </button>
        <button type="button" onClick={() => router.push(href)} className={buttonClasses({ variant: "primary", className: "flex-1 sm:flex-none" })}>
          <PlayIcon width={16} height={16} />
          Xem ngay
        </button>
      </div>
    </div>
  );
}
