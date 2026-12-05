/**
 * Horizontal bar list (label · bar · value). Plain HTML so labels wrap and stay readable;
 * the values are in the text, so the bars are decorative for screen readers.
 */
export default function BarList({
  rows,
  emptyText = "Chưa có dữ liệu.",
  unit = "",
}: {
  rows: Array<{ label: string; value: number }>;
  emptyText?: string;
  unit?: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted">{emptyText}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-foreground/85">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">
              {r.value.toLocaleString("vi-VN")}
              {unit ? <span className="ml-1 font-normal text-muted">{unit}</span> : null}
            </span>
          </div>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-accent-strong"
              style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
