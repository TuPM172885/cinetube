"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ShareIcon } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";

type WatchCtx = { theater: boolean; setTheater: (v: boolean) => void };
const Ctx = createContext<WatchCtx>({ theater: false, setTheater: () => {} });

/** Holds the watch page's theater-mode state. Escape leaves theater mode. */
export function WatchProvider({ children }: { children: ReactNode }) {
  const [theater, setTheater] = useState(false);
  useEffect(() => {
    if (!theater) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheater(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [theater]);
  return <Ctx.Provider value={{ theater, setTheater }}>{children}</Ctx.Provider>;
}

/**
 * Wraps the player. Theater mode widens the frame and dims the rest of the page with a
 * backdrop BEHIND the frame — nothing is ever drawn over the YouTube iframe.
 */
export function TheaterFrame({ children }: { children: ReactNode }) {
  const { theater, setTheater } = useContext(Ctx);
  return (
    <section
      aria-label="Trình phát video"
      data-theater={theater || undefined}
      className={cx(
        "relative mx-auto transition-[max-width] duration-500 ease-cinema",
        theater ? "z-50 max-w-[min(100%,calc((100svh-9rem)*16/9))]" : "max-w-6xl",
      )}
    >
      {theater ? (
        <div
          aria-hidden="true"
          onClick={() => setTheater(false)}
          className="fixed inset-0 -z-10 animate-fade-in bg-black/90 backdrop-blur-sm"
        />
      ) : null}
      {children}
    </section>
  );
}

export function TheaterButton() {
  const { theater, setTheater } = useContext(Ctx);
  return (
    <Button
      variant={theater ? "primary" : "secondary"}
      aria-pressed={theater}
      onClick={() => setTheater(!theater)}
      className="relative z-50"
      icon={
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M6 12h12" strokeDasharray="2 2" />
        </svg>
      }
    >
      {theater ? "Thoát chế độ rạp" : "Chế độ rạp"}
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
