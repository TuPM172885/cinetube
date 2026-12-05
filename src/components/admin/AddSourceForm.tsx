"use client";
import { useActionState } from "react";
import { addSourceAction, type ActionResult } from "@/app/admin/actions";

export default function AddSourceForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(addSourceAction, null);
  return (
    <form action={action} className="space-y-3">
      <label htmlFor="source-input" className="block text-sm font-medium text-neutral-300">
        URL kênh / playlist YouTube hoặc ID
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="source-input"
          name="input"
          required
          placeholder="https://www.youtube.com/@BlenderStudio hoặc …?list=PL…"
          className="flex-1 rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-red-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || disabled}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Đang xử lý…" : "Thêm nguồn"}
        </button>
      </div>
      <label className="flex items-center gap-2 text-sm text-neutral-400">
        <input type="checkbox" name="syncNow" defaultChecked className="accent-red-600" />
        Đồng bộ ngay sau khi thêm
      </label>
      <p className="text-xs text-neutral-500">
        Chỉ thêm kênh/playlist chính chủ có quyền phát hành phim hợp pháp. Hỗ trợ: <code>/channel/UC…</code>,{" "}
        <code>/@handle</code>, URL có <code>?list=</code>, hoặc ID thô.
      </p>
      {state && (
        <p
          role="status"
          className={
            "rounded-md border px-3 py-2 text-sm " +
            (state.ok ? "border-green-800 bg-green-950/40 text-green-300" : "border-red-900 bg-red-950/50 text-red-300")
          }
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
