"use client";
// Shown BELOW the player when a series episode ends: counts down, then opens the next episode.
// It never covers the YouTube iframe.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/Icons";

export const AUTOPLAY_SECONDS = 10;

export default function NextEpisodeCountdown({ href, label, onCancel }: { href: string; label: string; onCancel: () => void }) {
  const router = useRouter();
  const [left, setLeft] = useState(AUTOPLAY_SECONDS);

  useEffect(() => {
    if (left <= 0) {
      router.push(href);
      return;
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, href, router]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3"
    >
      <p className="text-sm text-foreground">
        Tập tiếp theo: <span className="font-semibold">{label}</span>
        <span className="text-muted"> — tự chuyển sau {Math.max(0, left)} giây</span>
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={buttonClasses({ variant: "ghost", size: "sm" })}>
          Hủy
        </button>
        <button type="button" onClick={() => router.push(href)} className={buttonClasses({ variant: "primary", size: "sm" })}>
          <PlayIcon width={14} height={14} />
          Xem ngay
        </button>
      </div>
    </div>
  );
}
