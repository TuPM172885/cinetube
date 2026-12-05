"use client";
// Client toggle; calls POST/DELETE /api/watchlist. Optimistic, reverts on failure.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { CheckIcon, PlusIcon } from "@/components/ui/Icons";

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
  const { toast } = useToast();
  const [inList, setInList] = useState(initialInList);
  const [pending, setPending] = useState(false);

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
      toast({ title: data.inList ? "Đã thêm vào danh sách" : "Đã bỏ khỏi danh sách", tone: data.inList ? "success" : "neutral" });
    } catch {
      setInList(!target);
      toast({ title: "Không thể cập nhật danh sách", description: "Vui lòng thử lại.", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      onClick={toggle}
      disabled={pending}
      aria-pressed={inList}
      variant={inList ? "outline" : "primary"}
      icon={
        inList ? (
          <CheckIcon width={18} height={18} className="animate-scale-in text-success" />
        ) : (
          <PlusIcon width={18} height={18} />
        )
      }
    >
      {inList ? "Trong danh sách" : "Thêm vào danh sách"}
    </Button>
  );
}
