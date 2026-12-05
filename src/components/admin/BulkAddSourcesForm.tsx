"use client";
// Add many sources at once (one per line, shared settings). Results are listed per line.
import { useActionState } from "react";
import { bulkAddSourcesAction, type BulkAddResult } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { cx } from "@/components/ui/cx";
import { PlusIcon } from "@/components/ui/Icons";
import SourceSettingsFields from "@/components/admin/SourceSettingsFields";
import { BULK_SOURCES_MAX } from "@/components/admin/bulk-sources";

export default function BulkAddSourcesForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState<BulkAddResult, FormData>(bulkAddSourcesAction, null);

  return (
    <form action={action} className="space-y-3">
      <label htmlFor="bulk-sources" className="block text-sm font-medium text-foreground/90">
        Mỗi dòng một kênh / playlist (tối đa {BULK_SOURCES_MAX})
      </label>
      <Textarea
        id="bulk-sources"
        name="inputs"
        required
        rows={6}
        placeholder={"https://www.youtube.com/@KenhA\nhttps://www.youtube.com/channel/UC…\n# dòng bắt đầu bằng # được bỏ qua"}
        className="font-mono text-sm"
        aria-describedby="bulk-sources-help"
      />
      <SourceSettingsFields idPrefix="bulk-source" />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button type="submit" loading={pending} disabled={disabled} icon={<PlusIcon width={16} height={16} />}>
          {pending ? "Đang thêm…" : "Thêm tất cả"}
        </Button>
        <p id="bulk-sources-help" className="text-xs text-subtle">
          Mọi nguồn dùng chung cài đặt ở trên. Chỉ tạo nguồn, chưa đồng bộ video.
        </p>
      </div>
      {state ? (
        <div role="status" className="space-y-2">
          <p
            className={cx(
              "rounded-xl border px-3.5 py-2.5 text-sm",
              state.ok ? "border-success/30 bg-success/10 text-success" : "border-danger/30 bg-danger/10 text-danger",
            )}
          >
            {state.message}
          </p>
          {state.lines.length > 0 ? (
            <ul className="divide-y divide-line rounded-xl border border-line text-sm">
              {state.lines.map((l) => (
                <li key={l.input} className="flex flex-col gap-0.5 px-3.5 py-2 sm:flex-row sm:gap-3">
                  <span className={cx("shrink-0 font-semibold", l.ok ? "text-success" : "text-danger")}>
                    {l.ok ? "✓" : "✗"}
                    <span className="sr-only">{l.ok ? " Thành công" : " Thất bại"}</span>
                  </span>
                  <code className="break-all text-foreground/85 sm:w-64 sm:shrink-0">{l.input}</code>
                  <span className="min-w-0 flex-1 text-muted">{l.message}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
