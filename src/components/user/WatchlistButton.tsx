"use client";
// Client toggle; calls POST/DELETE /api/watchlist. Optimistic, reverts on failure.
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function WatchlistButton({
  movieId,
  initialInList,
  loggedIn,
}: {
  movieId: string;
  initialInList: boolean;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [inList, setInList] = useState(initialInList);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function goLogin() {
    const next = window.location.pathname + window.location.search;
    router.push(`/login?next=${encodeURIComponent(next)}`);
  }

  async function toggle() {
    if (!loggedIn) return goLogin();
    if (pending) return;
    const target = !inList;
    setInList(target); // optimistic
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/watchlist", {
        method: target ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      if (res.status === 401) {
        setInList(!target);
        return goLogin();
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { inList?: boolean };
      setInList(Boolean(data.inList));
    } catch {
      setInList(!target);
      setError("Không thể cập nhật danh sách. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={inList}
        className={
          "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-70 " +
          (inList
            ? "border border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700"
            : "bg-red-600 text-white hover:bg-red-500")
        }
      >
        <span aria-hidden>{inList ? "✓" : "+"}</span>
        {inList ? "Đã thêm vào danh sách" : "Thêm vào danh sách"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
