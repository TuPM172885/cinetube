"use client";

import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function ToastDemo() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={() => toast({ title: "Đã thêm vào danh sách", tone: "success" })}>
        Toast thành công
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast({ title: "Đồng bộ thất bại", description: "Hết quota YouTube hôm nay.", tone: "danger" })}
      >
        Toast lỗi
      </Button>
      <Button variant="secondary" onClick={() => toast({ title: "Đang đồng bộ nguồn…", tone: "info" })}>
        Toast thông tin
      </Button>
      <Button variant="ghost" onClick={() => toast({ title: "Giữ đến khi đóng", durationMs: 0 })}>
        Toast không tự tắt
      </Button>
    </div>
  );
}
