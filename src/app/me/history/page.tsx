import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getWatchHistory } from "@/lib/user";
import { progressPercent } from "@/lib/auth/validation";
import { removeHistoryAction } from "../actions";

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
      <div className="rounded-xl border border-dashed border-neutral-800 px-6 py-16 text-center text-neutral-400">
        Bạn chưa xem phim nào.{" "}
        <Link href="/movies" className="text-red-500 hover:text-red-400">
          Khám phá phim
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900/50">
      {items.map((m) => {
        const pct = progressPercent(m.positionSec, m.progressDurationSec);
        return (
          <li key={m.id} className="flex items-center gap-4 p-3 sm:p-4">
            <Link
              href={`/movies/${m.slug}`}
              className="relative block aspect-video w-32 shrink-0 overflow-hidden rounded-md bg-neutral-800 sm:w-44"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube/TMDB thumbnails; image host config is owned by another module */}
              <img src={m.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 h-1 bg-neutral-700/80">
                <span className="block h-full bg-red-600" style={{ width: `${pct}%` }} />
              </span>
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                href={`/movies/${m.slug}`}
                className="line-clamp-2 font-medium text-white hover:text-red-400"
              >
                {m.title}
              </Link>
              <p className="mt-0.5 truncate text-xs text-neutral-400">{m.channelTitle}</p>
              <p className="mt-1 text-xs text-neutral-500">
                {m.finished ? (
                  <span className="text-green-500">Đã xem xong</span>
                ) : (
                  <>
                    Đã xem {pct}% · {fmtTime(m.positionSec)} / {fmtTime(m.progressDurationSec)}
                  </>
                )}{" "}
                · {dateFmt.format(m.watchedAt)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
              <Link
                href={`/movies/${m.slug}`}
                className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
              >
                {m.finished ? "Xem lại" : "Xem tiếp"}
              </Link>
              <form action={removeHistoryAction}>
                <input type="hidden" name="movieId" value={m.id} />
                <button
                  type="submit"
                  className="rounded-full px-3 py-1.5 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
                  aria-label={`Xóa ${m.title} khỏi lịch sử`}
                >
                  Xóa
                </button>
              </form>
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
        <div key={i} className="h-24 animate-pulse rounded-lg bg-neutral-800" />
      ))}
    </div>
  );
}
