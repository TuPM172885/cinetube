import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-neutral-950 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.15),transparent_60%)] px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/80 p-8 shadow-2xl backdrop-blur">
        <Link href="/" className="mb-6 block text-center text-2xl font-extrabold tracking-tight text-white">
          Cine<span className="text-red-600">Tube</span>
        </Link>
        <h1 className="text-center text-xl font-semibold text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-center text-sm text-neutral-400">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function AuthFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-10 animate-pulse rounded-md bg-neutral-800" />
      ))}
    </div>
  );
}
