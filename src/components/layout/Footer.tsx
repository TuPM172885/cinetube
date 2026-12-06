import Link from "next/link";
import BrandMark from "@/components/layout/BrandMark";

const COLUMNS: Array<{ title: string; links: Array<{ href: string; label: string; external?: boolean }> }> = [
  {
    title: "Khám phá",
    links: [
      { href: "/#tat-ca", label: "Kho phim" },
      { href: "/?format=new#tat-ca", label: "Đang ra tập mới" },
      { href: "/?sort=popular#tat-ca", label: "Xem nhiều nhất" },
      { href: "/?format=full#tat-ca", label: "Phim trọn bộ" },
      { href: "/?tag=tu-tien#tat-ca", label: "Phim tu tiên" },
    ],
  },
  {
    title: "Tài khoản",
    links: [
      { href: "/me/watchlist", label: "Danh sách của tôi" },
      { href: "/me/history", label: "Lịch sử xem" },
      { href: "/login", label: "Đăng nhập" },
      { href: "/register", label: "Đăng ký" },
    ],
  },
  {
    title: "Pháp lý",
    links: [
      { href: "/ban-quyen", label: "Bản quyền & gỡ nội dung" },
      { href: "https://www.youtube.com/t/terms", label: "Điều khoản dịch vụ YouTube", external: true },
      { href: "https://policies.google.com/privacy", label: "Chính sách quyền riêng tư của Google", external: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-black/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm text-muted sm:px-6 md:grid-cols-[1.6fr_repeat(3,1fr)] lg:px-8">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-2" aria-label="CineTube — Trang chủ">
            <BrandMark size={28} />
            <span className="text-lg font-extrabold tracking-tight text-foreground">
              Cine<span className="text-accent">Tube</span>
            </span>
          </Link>
          <p className="max-w-sm leading-relaxed">
            Tổng hợp phim được các kênh YouTube phát hành công khai và cho phép nhúng, phát bằng trình phát YouTube chính
            thức. Chúng tôi không tải về hay lưu trữ lại bất kỳ video nào.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="space-y-3">
            <h2 className="text-caption font-semibold uppercase tracking-[0.2em] text-subtle">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  {l.external ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="transition hover:text-accent">
                      {l.label}
                      <span className="sr-only"> (mở thẻ mới)</span>
                    </a>
                  ) : (
                    <Link href={l.href} className="transition hover:text-accent">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs leading-relaxed text-subtle sm:px-6 lg:px-8">
          Video thuộc quyền sở hữu của kênh YouTube gốc; lượt xem được tính cho kênh gốc. Chủ sở hữu nội dung cần gỡ
          video xin xem <Link href="/ban-quyen" className="underline underline-offset-2 hover:text-accent">chính sách bản quyền</Link>.
        </p>
      </div>
    </footer>
  );
}
