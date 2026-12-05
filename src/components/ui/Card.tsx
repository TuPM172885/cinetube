import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

/** Raised panel. `padded={false}` for tables/lists that touch the edges. */
export function Card({
  padded = true,
  className,
  ...props
}: ComponentProps<"section"> & { padded?: boolean }) {
  return (
    <section
      className={cx("rounded-2xl border border-line bg-surface/70 shadow-card", padded && "p-5 sm:p-6", className)}
      {...props}
    />
  );
}

/** Card heading row: title + optional description on the left, `action` on the right. */
export function CardHeader({
  title,
  description,
  action,
  className,
  as: Heading = "h2",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={cx("mb-4 flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0 space-y-1">
        <Heading className="text-base font-bold text-foreground">{title}</Heading>
        {description ? <p className="text-sm text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Big-number tile for dashboards. */
export function StatCard({
  label,
  value,
  hint,
  icon,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("rounded-2xl border border-line bg-surface/70 p-5 shadow-card", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {icon ? <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent">{icon}</span> : null}
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-foreground tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-subtle">{hint}</p> : null}
    </div>
  );
}
