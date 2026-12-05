import type { ComponentProps, ReactNode } from "react";
import { ChevronDownIcon } from "./Icons";
import { cx } from "./cx";

/** Shared look of text-like controls; exported for one-off controls (e.g. a search box with an icon). */
export const fieldClasses =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-foreground " +
  "placeholder:text-subtle transition duration-200 ease-cinema hover:border-line-strong " +
  "focus-visible:border-accent focus-visible:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-invalid:border-danger/70";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(fieldClasses, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(fieldClasses, "h-auto min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

/** Native select (keeps keyboard/no-JS behaviour) with a custom chevron. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cx("relative", className)}>
      <select className={cx(fieldClasses, "appearance-none pr-10")} {...props}>
        {children}
      </select>
      <ChevronDownIcon
        width={16}
        height={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  );
}

/**
 * Label + control + hint/error. The control is rendered by `children` and must use `id`;
 * wire `aria-describedby={describedBy(id, …)}` and `aria-invalid` on it yourself.
 */
export function Field({
  id,
  label,
  hint,
  error,
  srOnlyLabel = false,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  srOnlyLabel?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={id} className={srOnlyLabel ? "sr-only" : "block text-sm font-medium text-foreground/90"}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The aria-describedby value matching what `<Field>` renders for the same props. */
export function describedBy(id: string, { hint, error }: { hint?: unknown; error?: unknown }): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
