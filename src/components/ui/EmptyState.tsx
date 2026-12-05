import type { ReactNode } from "react";
import { FilmIcon } from "@/components/ui/Icons";

export default function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-2xl border border-white/10 bg-surface/60 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-accent/10 text-accent">
        <FilmIcon width={28} height={28} />
      </span>
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {children ? <div className="text-sm leading-relaxed text-muted">{children}</div> : null}
      {action}
    </div>
  );
}
