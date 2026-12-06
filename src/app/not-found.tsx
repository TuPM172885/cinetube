import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { SearchIcon } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-24 text-center">
      <ReelArt />
      <p className="text-caption font-semibold uppercase tracking-[0.3em] text-accent">Lỗi 404</p>
      <h1 className="text-title font-extrabold text-foreground">Cuộn phim này không có ở đây</h1>
      <p className="text-muted">
        Trang hoặc bộ phim này không tồn tại, đã bị gỡ khỏi YouTube hoặc tạm thời bị ẩn. Hãy thử tìm phim khác nhé.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Về trang chủ</ButtonLink>
        <ButtonLink href="/#tat-ca" variant="outline" icon={<SearchIcon width={16} height={16} />}>
          Tìm trong kho phim
        </ButtonLink>
      </div>
    </section>
  );
}

/** Light decorative illustration: an empty film reel. */
function ReelArt() {
  return (
    <svg width={120} height={120} viewBox="0 0 120 120" aria-hidden="true" className="text-accent">
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="4 6" />
      <circle cx="60" cy="60" r="34" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="3" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={60 + 20 * Math.cos((deg * Math.PI) / 180)}
          cy={60 + 20 * Math.sin((deg * Math.PI) / 180)}
          r="6"
          fill="currentColor"
          fillOpacity="0.6"
        />
      ))}
      <circle cx="60" cy="60" r="4" fill="currentColor" />
    </svg>
  );
}
