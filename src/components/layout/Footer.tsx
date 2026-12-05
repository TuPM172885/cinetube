import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-black/30">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-muted sm:px-6 md:grid-cols-[2fr_1fr] lg:px-8">
        <div className="space-y-3">
          <p className="text-base font-extrabold text-white">
            Cine<span className="text-accent">Tube</span>
          </p>
          <p className="max-w-xl leading-relaxed">
            CineTube tổng hợp phim được các kênh YouTube chính chủ phát hành công khai và cho phép nhúng. Phim được
            phát bằng trình phát YouTube chính thức; chúng tôi không tải về hay lưu trữ lại bất kỳ video nào.
          </p>
          <p className="max-w-xl leading-relaxed">
            Video thuộc quyền sở hữu của kênh YouTube gốc. Mọi yêu cầu về bản quyền xin liên hệ trực tiếp chủ kênh.
          </p>
        </div>
        <nav aria-label="Liên kết chân trang">
          <ul className="space-y-2">
            <li>
              <Link href="/movies" className="hover:text-accent">
                Kho phim
              </Link>
            </li>
            <li>
              <Link href="/genres" className="hover:text-accent">
                Thể loại
              </Link>
            </li>
            <li>
              <Link href="/movies?sort=popular" className="hover:text-accent">
                Xem nhiều nhất
              </Link>
            </li>
            <li>
              <a
                href="https://www.youtube.com/t/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent"
              >
                Điều khoản dịch vụ YouTube
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
