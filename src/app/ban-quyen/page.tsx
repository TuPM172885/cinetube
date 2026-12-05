import type { Metadata } from "next";
import Link from "next/link";
import { env } from "@/lib/env";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Bản quyền & gỡ nội dung",
  description: "Cách CineTube hiển thị video YouTube và quy trình gỡ nội dung theo yêu cầu của chủ sở hữu bản quyền.",
  alternates: { canonical: "/ban-quyen" },
};

export default function CopyrightPage() {
  const email = env.CONTACT_EMAIL;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <p className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">Pháp lý</p>
        <h1 className="text-title font-extrabold text-foreground">Bản quyền &amp; gỡ nội dung</h1>
      </header>

      <Card className="space-y-3 leading-relaxed text-foreground/85">
        <h2 className="text-lg font-bold text-foreground">CineTube hiển thị video như thế nào</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Mọi video được phát bằng <strong>trình phát nhúng chính thức của YouTube</strong>. CineTube không tải về, không lưu
            trữ và không phát lại video từ máy chủ của mình; lượt xem và quảng cáo thuộc về kênh đăng tải.
          </li>
          <li>Chỉ những video công khai mà kênh cho phép nhúng mới được hiển thị. Video bị gỡ trên YouTube sẽ tự ẩn khỏi CineTube.</li>
          <li>Mỗi video đều ghi rõ kênh đăng tải, có liên kết xem trên YouTube và đăng ký kênh.</li>
          <li>
            Mục <Link href="/series" className="text-accent hover:underline">Phim AI</Link> gom các video phim hoạt hình tạo bằng AI
            từ nhiều kênh YouTube. Kênh đăng tải có thể không phải là tác giả gốc của nội dung.
          </li>
        </ul>
      </Card>

      <Card className="space-y-3 leading-relaxed text-foreground/85">
        <h2 className="text-lg font-bold text-foreground">Yêu cầu gỡ nội dung</h2>
        <p>
          Nếu bạn là chủ sở hữu bản quyền (hoặc người được ủy quyền) và không muốn nội dung của mình xuất hiện trên CineTube,
          hãy gửi yêu cầu kèm:
        </p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Đường dẫn trang CineTube hoặc đường dẫn video YouTube cần gỡ (có thể là cả một bộ phim hoặc một kênh).</li>
          <li>Thông tin chứng minh quyền sở hữu (tên tác phẩm gốc, đường dẫn bản gốc, giấy ủy quyền nếu có).</li>
          <li>Thông tin liên hệ của bạn.</li>
        </ol>
        {email ? (
          <p>
            Gửi về:{" "}
            <a href={`mailto:${email}?subject=${encodeURIComponent("Yêu cầu gỡ nội dung CineTube")}`} className="font-semibold text-accent hover:underline">
              {email}
            </a>
            . Chúng tôi ẩn nội dung trong thời gian sớm nhất sau khi xác minh.
          </p>
        ) : (
          <p>Địa chỉ liên hệ đang được cập nhật.</p>
        )}
        <p className="text-sm text-muted">
          Gỡ khỏi CineTube không xóa video trên YouTube. Để video bị gỡ tận gốc, hãy gửi khiếu nại bản quyền trực tiếp tới
          YouTube qua{" "}
          <a
            href="https://support.google.com/youtube/answer/2807622"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-accent"
          >
            biểu mẫu của YouTube
            <span className="sr-only"> (mở thẻ mới)</span>
          </a>
          .
        </p>
      </Card>
    </div>
  );
}
