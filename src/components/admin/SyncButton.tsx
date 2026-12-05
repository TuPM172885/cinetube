"use client";
import { useState, useTransition } from "react";
import { syncSourceAction, type ActionResult } from "@/app/admin/actions";

export default function SyncButton({ sourceId, disabled }: { sourceId: string; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending || disabled}
        onClick={() =>
          startTransition(async () => {
            setResult(null);
            try {
              setResult(await syncSourceAction(sourceId));
            } catch {
              setResult({ ok: false, message: "Không thể đồng bộ. Vui lòng thử lại." });
            }
          })
        }
        className="whitespace-nowrap rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Đang đồng bộ…" : "Đồng bộ ngay"}
      </button>
      {result && (
        <p role="status" className={`max-w-xs text-right text-xs ${result.ok ? "text-green-400" : "text-red-400"}`}>
          {result.message}
        </p>
      )}
    </div>
  );
}
