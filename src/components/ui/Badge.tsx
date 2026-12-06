import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-white/5 text-foreground/80",
  accent: "border-accent/30 bg-accent/15 text-accent",
  success: "border-success/30 bg-success/15 text-success",
  warning: "border-warning/30 bg-warning/15 text-warning",
  danger: "border-danger/30 bg-danger/15 text-danger",
  info: "border-info/30 bg-info/15 text-info",
};

export function badgeClasses(tone: Tone = "neutral", className?: string): string {
  return cx(
    "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-caption font-semibold",
    TONES[tone],
    className,
  );
}

/** Small status/label pill (non-interactive). */
export function Badge({ tone, className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={badgeClasses(tone, className)}>{children}</span>;
}

const CHIP =
  "inline-flex h-10 items-center gap-1.5 sm:h-8 whitespace-nowrap rounded-full border px-3.5 text-xs font-medium " +
  "transition duration-200 ease-cinema";

export function chipClasses(active = false, className?: string): string {
  return cx(
    CHIP,
    active
      ? "border-accent bg-accent text-accent-foreground"
      : "border-line bg-white/5 text-foreground/85 hover:border-accent/60 hover:text-accent",
    className,
  );
}

/** Interactive pill link (genre tags, filter chips). `active` marks the current choice. */
export function ChipLink({ active = false, className, ...props }: ComponentProps<typeof Link> & { active?: boolean }) {
  return <Link aria-current={active ? "true" : undefined} className={chipClasses(active, className)} {...props} />;
}
