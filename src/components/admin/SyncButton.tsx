"use client";
import { useState, useTransition } from "react";
import { syncSourceAction, type ActionResult } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/components/ui/cx";

export default function SyncButton({ sourceId, disabled }: { sourceId: string; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>(null);
  const { toast } = useToast();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        loading={pending}
        disabled={disabled}
        onClick={() =>
          startTransition(async () => {
            setResult(null);
            let r: ActionResult;
            try {
              r = await syncSourceAction(sourceId);
            } catch {
              r = { ok: false, message: "Không thể đồng bộ. Vui lòng thử lại." };
            }
            setResult(r);
            if (r) toast({ title: r.ok ? "Đồng bộ xong" : "Đồng bộ thất bại", description: r.message, tone: r.ok ? "success" : "danger" });
          })
        }
      >
        {pending ? "Đang đồng bộ…" : "Đồng bộ ngay"}
      </Button>
      {result && (
        <p role="status" className={cx("max-w-xs text-right text-xs", result.ok ? "text-success" : "text-danger")}>
          {result.message}
        </p>
      )}
    </div>
  );
}
