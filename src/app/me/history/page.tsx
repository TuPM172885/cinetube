import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getWatchHistory } from "@/lib/user";
import { progressPercent } from "@/lib/auth/validation";
import MovieImage from "@/components/catalog/MovieImage";
import RemoveHistoryButton from "@/components/user/RemoveHistoryButton";
import EmptyState from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PlayIcon } from "@/components/ui/Icons";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Lịch sử xem", robots: { index: false } };

export default function HistoryPage() {
  return (
    <Suspense fallback={<HistorySkeleton />}>
      <HistoryContent />
    </Suspense>
  );
}

function fmtTime(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

const dateFmt = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

async function HistoryContent() {
  const user = await requireUser("/me/history");
  const items = await getWatchHistory(user.id);

  if (items.length === 0) {
    return (
      <EmptyState title="Bạn chưa xem phim nào" action={<ButtonLink href="/#tat-ca">Khám phá phim</ButtonLink>}>
        Phim bạn xem sẽ xuất hiện ở đây để bạn xem tiếp đúng chỗ đã dừng.
      </EmptyState>
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/60 shadow-card">
      {items.map((m) => {
        const pct = progressPercent(m.positionSec, m.progressDurationSec);
        return (
          <li key={m.id} className="group flex items-center gap-4 p-3 transition hover:bg-white/[0.03] sm:p-4">
            <Link
              href={`/movies/${m.slug}`}
              className="relative block aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line sm:w-48"
            >
              <MovieImage src={m.thumbnailUrl} alt="" sizes="(min-width: 640px) 192px, 128px" className="object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-foreground">
                  <PlayIcon width={16} height={16} />
                </span>
              </span>
              <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
              </span>
            </Link>
            <div className="min-w-0 flex-1 space-y-1">
              <Link href={`/movies/${m.slug}`} className="line-clamp-2 font-semibold text-foreground hover:text-accent-strong">
                {m.title}
              </Link>
              <p className="truncate text-xs text-muted">{m.channelTitle}</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle">
                {m.finished ? (
                  <Badge tone="success">Đã xem xong</Badge>
                ) : (
                  <span>
                    Đã xem {pct}% · {fmtTime(m.positionSec)} / {fmtTime(m.progressDurationSec)}
                  </span>
                )}
                <span>{dateFmt.format(m.watchedAt)}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <ButtonLink href={`/movies/${m.slug}`} size="sm" className="hidden sm:inline-flex">
                {m.finished ? "Xem lại" : "Xem tiếp"}
              </ButtonLink>
              <RemoveHistoryButton movieId={m.id} title={m.title} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-3" aria-busy aria-label="Đang tải">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 rounded-2xl" />
      ))}
    </div>
  );
}
