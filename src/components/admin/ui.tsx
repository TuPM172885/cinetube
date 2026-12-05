import Link from "next/link";
import type { ReactNode } from "react";
import { MOVIE_STATUS } from "@/lib/constants";

const dateTimeFmt = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function formatDateTime(d: Date | null | undefined): string {
  return d ? dateTimeFmt.format(d) : "—";
}

export function formatDuration(totalSec: number): string {
  const m = Math.round(totalSec / 60);
  if (m < 60) return `${m} phút`;
  return `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}

export function AdminSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="Đang tải">
      <div className="h-8 w-64 animate-pulse rounded bg-neutral-800" />
      <div className="h-10 animate-pulse rounded bg-neutral-900" />
      <div className="h-64 animate-pulse rounded-lg bg-neutral-900" />
    </div>
  );
}

export function TableSkeleton() {
  return <div className="h-96 animate-pulse rounded-lg bg-neutral-900" aria-busy aria-label="Đang tải" />;
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-400">{title}</h2>}
      {children}
    </section>
  );
}

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  [MOVIE_STATUS.ACTIVE]: { label: "Hiển thị", cls: "bg-green-900/50 text-green-300 border-green-800" },
  [MOVIE_STATUS.HIDDEN]: { label: "Đã ẩn", cls: "bg-neutral-800 text-neutral-300 border-neutral-700" },
  [MOVIE_STATUS.REMOVED]: { label: "Đã gỡ", cls: "bg-red-950/60 text-red-300 border-red-900" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, cls: "bg-neutral-800 text-neutral-300 border-neutral-700" };
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

/** Prev/next pagination that preserves the other query params. */
export function Pagination({
  basePath,
  params,
  page,
  totalPages,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const btn = "rounded-md border border-neutral-700 px-3 py-1.5 text-sm";
  return (
    <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Phân trang">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${btn} text-neutral-200 hover:bg-neutral-800`}>
          ← Trước
        </Link>
      ) : (
        <span className={`${btn} cursor-not-allowed text-neutral-600`}>← Trước</span>
      )}
      <span className="text-sm text-neutral-400">
        Trang {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={`${btn} text-neutral-200 hover:bg-neutral-800`}>
          Sau →
        </Link>
      ) : (
        <span className={`${btn} cursor-not-allowed text-neutral-600`}>Sau →</span>
      )}
    </nav>
  );
}

export function parsePage(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}
