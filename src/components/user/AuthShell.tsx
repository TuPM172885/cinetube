import Link from "next/link";
import type { ReactNode } from "react";
import BrandMark from "@/components/layout/BrandMark";
import { CheckIcon } from "@/components/ui/Icons";

const PERKS = [
  "Lưu phim vào danh sách để xem sau",
  "Xem tiếp đúng chỗ đã dừng, trên mọi thiết bị",
  "Miễn phí, phim từ kênh YouTube chính chủ",
];

/** Two-column auth layout: brand panel (desktop only) + form card. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-surface/80 shadow-pop backdrop-blur lg:grid-cols-[1.1fr_1fr]">
        <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden p-10 lg:flex">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(600px_400px_at_0%_0%,rgb(245_179_1/0.25),transparent_70%),radial-gradient(500px_400px_at_100%_100%,rgb(96_165_250/0.12),transparent_70%)]"
          />
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="CineTube — Trang chủ">
            <BrandMark size={36} />
            <span className="text-2xl font-extrabold tracking-tight text-foreground">
              Cine<span className="text-accent">Tube</span>
            </span>
          </Link>
          <div className="space-y-6">
            <p className="text-title font-extrabold text-foreground">Rạp phim hợp pháp, ngay trên trình duyệt.</p>
            <ul className="space-y-3">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-sm text-foreground/80">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                    <CheckIcon width={12} height={12} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-subtle">Video thuộc quyền sở hữu của kênh YouTube gốc.</p>
        </aside>

        <div className="border-line p-6 sm:p-10 lg:border-l">
          <Link href="/" className="mb-6 flex items-center justify-center gap-2 lg:hidden" aria-label="CineTube — Trang chủ">
            <BrandMark size={30} />
            <span className="text-xl font-extrabold tracking-tight text-foreground">
              Cine<span className="text-accent">Tube</span>
            </span>
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function AuthFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-11 animate-pulse rounded-xl bg-surface-2" />
      ))}
    </div>
  );
}
