import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-24 text-center">
      <p className="text-7xl font-black tracking-tighter text-accent">404</p>
      <h1 className="text-2xl font-bold text-white sm:text-3xl">Không tìm thấy nội dung bạn cần</h1>
      <p className="text-muted">
        Trang hoặc bộ phim này không tồn tại, đã bị gỡ khỏi YouTube hoặc tạm thời bị ẩn. Hãy thử tìm phim khác nhé.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-accent px-6 py-3 text-sm font-bold text-black transition hover:bg-accent-strong"
        >
          Về trang chủ
        </Link>
        <Link
          href="/movies"
          className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/5"
        >
          Xem kho phim
        </Link>
      </div>
    </section>
  );
}
