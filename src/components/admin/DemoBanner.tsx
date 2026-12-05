import { AlertIcon } from "@/components/ui/Icons";

export default function DemoBanner() {
  return (
    <div
      role="status"
      className="mt-5 flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning"
    >
      <AlertIcon width={18} height={18} className="mt-0.5 shrink-0" />
      <p className="text-foreground/85">
        <strong className="font-semibold text-warning">Chế độ demo:</strong> chưa cấu hình{" "}
        <code className="rounded bg-black/30 px-1 text-warning">YOUTUBE_API_KEY</code>. Trang web đang chạy trên dữ liệu
        mẫu; thêm nguồn mới và đồng bộ sẽ không hoạt động cho tới khi bạn đặt khóa API trong{" "}
        <code className="rounded bg-black/30 px-1 text-warning">.env</code> và khởi động lại máy chủ.
      </p>
    </div>
  );
}
