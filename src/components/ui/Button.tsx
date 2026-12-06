import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import Spinner from "./Spinner";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold " +
  "transition duration-200 ease-cinema disabled:pointer-events-none disabled:opacity-50 " +
  "aria-disabled:pointer-events-none aria-disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground shadow-glow hover:bg-accent-strong active:scale-[0.98]",
  secondary: "bg-surface-3 text-foreground hover:bg-white/15 active:scale-[0.98]",
  outline: "border border-line-strong bg-white/5 text-foreground backdrop-blur hover:border-white/40 hover:bg-white/10",
  ghost: "text-foreground/80 hover:bg-white/10 hover:text-foreground",
  danger: "bg-danger-strong text-white hover:bg-danger active:scale-[0.98]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-10 rounded-full px-3.5 text-xs sm:h-8 sm:px-3",
  // Mobile gets 44px touch targets; desktop keeps the denser size.
  md: "h-11 rounded-full px-5 text-sm sm:h-10",
  lg: "h-12 rounded-full px-7 text-base",
  icon: "size-11 rounded-full sm:size-10",
  "icon-sm": "size-10 rounded-full sm:size-8",
};

/** Class string for anything that should look like a button (links, summary, labels…). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
  return cx(BASE, VARIANTS[variant], SIZES[size], className);
}

type CommonProps = { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode };

/**
 * `<button>` with the shared look. `loading` disables it, shows a spinner and sets aria-busy;
 * icon-only buttons (size "icon") must get an `aria-label`.
 */
export function Button({
  variant,
  size,
  icon,
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ComponentProps<"button"> & CommonProps & { loading?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

/** next/link styled as a button. */
export function ButtonLink({
  variant,
  size,
  icon,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & CommonProps) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...props}>
      {icon}
      {children}
    </Link>
  );
}
