import Link from "next/link";
import type { ReactNode } from "react";
import { MOVIE_STATUS } from "@/lib/constants";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Card as UiCard } from "@/components/ui/Card";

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
      <div className="h-8 w-64 animate-pulse rounded-lg bg-surface-2" />
      <div className="h-10 w-96 max-w-full animate-pulse rounded-full bg-surface-2" />
      <div className="h-64 animate-pulse rounded-2xl bg-surface-2" />
    </div>
  );
}

export function TableSkeleton() {
  return <div className="h-96 animate-pulse rounded-2xl bg-surface-2" aria-busy aria-label="Đang tải" />;
}

/** Admin panel: the shared Card with an optional small caps title. */
export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <UiCard className={className}>
      {title && <h2 className="mb-3 text-caption font-semibold uppercase tracking-[0.2em] text-subtle">{title}</h2>}
      {children}
    </UiCard>
  );
}

const STATUS_LABEL: Record<string, { label: string; tone: Tone }> = {
  [MOVIE_STATUS.ACTIVE]: { label: "Hiển thị", tone: "success" },
  [MOVIE_STATUS.HIDDEN]: { label: "Đã ẩn", tone: "neutral" },
  [MOVIE_STATUS.REMOVED]: { label: "Đã gỡ", tone: "danger" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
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
  const btn = "rounded-full border border-line px-4 py-1.5 text-sm transition";
  return (
    <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Phân trang">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${btn} text-foreground/85 hover:border-accent/60 hover:text-accent`}>
          ← Trước
        </Link>
      ) : (
        <span className={`${btn} cursor-not-allowed text-subtle opacity-60`}>← Trước</span>
      )}
      <span className="text-sm text-muted">
        Trang {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={`${btn} text-foreground/85 hover:border-accent/60 hover:text-accent`}>
          Sau →
        </Link>
      ) : (
        <span className={`${btn} cursor-not-allowed text-subtle opacity-60`}>Sau →</span>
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
