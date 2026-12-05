"use client"; // Error boundaries must be Client Components

import Link from "next/link";

// Catches unexpected render errors below the root layout (DB down, bad data...) so the
// header/footer stay usable. The digest matches the server log line; never show raw messages.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <section role="alert" className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-24 text-center">
      <p className="text-6xl font-black tracking-tighter text-accent">Ối!</p>
      <h1 className="text-2xl font-bold text-white sm:text-3xl">Đã có lỗi xảy ra</h1>
      <p className="text-muted">Máy chủ gặp sự cố khi tải trang này. Bạn thử lại sau giây lát nhé.</p>
      {digest ? <p className="text-xs text-muted">Mã lỗi: {digest}</p> : null}
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-accent px-6 py-3 text-sm font-bold text-black transition hover:bg-accent-strong"
        >
          Thử lại
        </button>
        <Link
          href="/"
          className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/5"
        >
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
