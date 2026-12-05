"use client";
import { useActionState, useEffect, useRef } from "react";
import { addSourceAction, type ActionResult } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/components/ui/cx";
import { PlusIcon } from "@/components/ui/Icons";
import SourceSettingsFields from "@/components/admin/SourceSettingsFields";

export default function AddSourceForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(addSourceAction, null);
  const { toast } = useToast();
  const lastShown = useRef<ActionResult>(null);

  useEffect(() => {
    if (!state || state === lastShown.current) return;
    lastShown.current = state;
    toast({ title: state.ok ? "Đã thêm nguồn" : "Không thêm được nguồn", description: state.message, tone: state.ok ? "success" : "danger" });
  }, [state, toast]);

  return (
    <form action={action} className="space-y-3">
      <label htmlFor="source-input" className="block text-sm font-medium text-foreground/90">
        URL kênh / playlist YouTube hoặc ID
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="source-input"
          name="input"
          required
          placeholder="https://www.youtube.com/@BlenderStudio hoặc …?list=PL…"
          className="flex-1"
          aria-describedby="source-help"
        />
        <Button type="submit" loading={pending} disabled={disabled} className="h-11 rounded-xl" icon={<PlusIcon width={16} height={16} />}>
          {pending ? "Đang xử lý…" : "Thêm nguồn"}
        </Button>
      </div>
      <SourceSettingsFields idPrefix="new-source" />
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="syncNow" defaultChecked className="size-4 accent-[var(--color-accent)]" />
        Đồng bộ ngay sau khi thêm
      </label>
      <p id="source-help" className="text-xs text-subtle">
        Phim lẻ: chỉ thêm kênh/playlist chính chủ. Phim AI nhiều tập: được thêm kênh lồng tiếng (xem chính sách
        bản quyền), video mới sẽ vào hàng chờ duyệt. Hỗ trợ: <code>/channel/UC…</code>,{" "}
        <code>/@handle</code>, URL có <code>?list=</code>, hoặc ID thô.
      </p>
      {state && (
        <p
          role="status"
          className={cx(
            "rounded-xl border px-3.5 py-2.5 text-sm",
            state.ok ? "border-success/30 bg-success/10 text-success" : "border-danger/30 bg-danger/10 text-danger",
          )}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
