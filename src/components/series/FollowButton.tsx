"use client";
// Follow / unfollow a series (POST/DELETE /api/follow). Optimistic, reverts on failure.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { BellIcon, CheckIcon } from "@/components/ui/Icons";
import PushToggle from "@/components/push/PushToggle";

export default function FollowButton({
  seriesId,
  initialFollowing,
  loggedIn,
  vapidPublicKey = "",
}: {
  seriesId: string;
  initialFollowing: boolean;
  loggedIn: boolean;
  /** When set, a "Bật thông báo tập mới" button appears next to it while following. */
  vapidPublicKey?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);

  function goLogin() {
    const next = window.location.pathname + window.location.search;
    router.push(`/login?next=${encodeURIComponent(next)}`);
  }

  async function toggle() {
    if (!loggedIn) return goLogin();
    if (pending) return;
    const target = !following;
    setFollowing(target);
    setPending(true);
    try {
      const res = await fetch("/api/follow", {
        method: target ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seriesId }),
      });
      if (res.status === 401) {
        setFollowing(!target);
        return goLogin();
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { following?: boolean };
      setFollowing(Boolean(data.following));
      toast({
        title: data.following ? "Đã theo dõi bộ phim" : "Đã bỏ theo dõi",
        description: data.following ? "Tập mới sẽ hiện ở trang chủ, mục “Bộ bạn đang theo dõi”." : undefined,
        tone: data.following ? "success" : "neutral",
      });
    } catch {
      setFollowing(!target);
      toast({ title: "Không thể cập nhật theo dõi", description: "Vui lòng thử lại.", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        onClick={toggle}
        disabled={pending}
        aria-pressed={following}
        size="lg"
        variant={following ? "outline" : "secondary"}
        icon={
          following ? (
            <CheckIcon width={18} height={18} className="animate-scale-in text-success" />
          ) : (
            <BellIcon width={18} height={18} />
          )
        }
      >
        {following ? "Đang theo dõi" : "Theo dõi"}
      </Button>
      {following && vapidPublicKey ? <PushToggle vapidPublicKey={vapidPublicKey} loggedIn={loggedIn} compact /> : null}
    </>
  );
}
