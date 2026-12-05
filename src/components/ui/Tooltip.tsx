import type { ReactNode } from "react";
import { cx } from "./cx";

/**
 * CSS-only tooltip shown on hover and keyboard focus. It is visual help only: the trigger
 * must already have an accessible name (visible text or aria-label).
 */
export default function Tooltip({
  label,
  side = "top",
  className,
  children,
}: {
  label: ReactNode;
  side?: "top" | "bottom";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cx("group/tip relative inline-flex", className)}>
      {children}
      <span
        aria-hidden="true"
        className={cx(
          "pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line",
          "bg-surface-3 px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-pop transition duration-150",
          "group-hover/tip:opacity-100 group-focus-within/tip:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {label}
      </span>
    </span>
  );
}
