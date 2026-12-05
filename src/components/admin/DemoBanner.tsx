export default function DemoBanner() {
  return (
    <div role="status" className="mt-4 rounded-lg border border-amber-700/60 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
      <strong className="font-semibold">Chế độ demo:</strong> chưa cấu hình <code className="rounded bg-black/30 px-1">YOUTUBE_API_KEY</code>.
      Trang web đang chạy trên dữ liệu mẫu; thêm nguồn mới và đồng bộ sẽ không hoạt động cho tới khi bạn đặt khóa API
      trong <code className="rounded bg-black/30 px-1">.env</code> và khởi động lại máy chủ.
    </div>
  );
}
