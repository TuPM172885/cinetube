"use client";
// Turn web push on/off for this browser (service worker /sw.js + POST/DELETE /api/push).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { BellIcon, CheckIcon } from "@/components/ui/Icons";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function urlBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function detect(): State {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    // iOS only exposes push to web apps added to the home screen.
    return ios && !standalone ? "ios-install" : "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  return "off";
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export default function PushToggle({
  vapidPublicKey,
  loggedIn,
  compact = false,
}: {
  vapidPublicKey: string;
  loggedIn: boolean;
  /** Small inline version (series page) instead of the settings card text. */
  compact?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, setState] = useState<State>("loading");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let alive = true;
    const base = detect();
    if (base !== "off") {
      queueMicrotask(() => alive && setState(base));
      return;
    }
    currentSubscription()
      .then((sub) => alive && setState(sub && Notification.permission === "granted" ? "on" : "off"))
      .catch(() => alive && setState("off"));
    return () => {
      alive = false;
    };
  }, []);

  if (!vapidPublicKey) return null;

  async function enable() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setPending(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(vapidPublicKey) }));
      const res = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? String(res.status));
      setState("on");
      toast({ title: "Đã bật thông báo", description: "Bạn sẽ nhận thông báo khi bộ đang theo dõi có tập mới.", tone: "success" });
    } catch (e) {
      toast({ title: "Không bật được thông báo", description: e instanceof Error ? e.message : undefined, tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await fetch("/api/push", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setState("off");
      toast({ title: "Đã tắt thông báo trên thiết bị này", tone: "neutral" });
    } catch {
      toast({ title: "Không tắt được thông báo", description: "Vui lòng thử lại.", tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  if (state === "loading") return null;
  if (state === "unsupported") {
    return compact ? null : <p className="text-sm text-muted">Trình duyệt này không hỗ trợ thông báo đẩy.</p>;
  }
  if (state === "ios-install") {
    return (
      <p className="text-sm text-muted">
        Trên iPhone/iPad: bấm <span className="font-semibold text-foreground">Chia sẻ → Thêm vào MH chính</span>, mở CineTube từ
        màn hình chính rồi bật thông báo.
      </p>
    );
  }
  if (state === "denied") {
    return (
      <p className="text-sm text-muted">
        Thông báo đang bị chặn. Mở cài đặt trang web của trình duyệt, cho phép thông báo rồi tải lại trang.
      </p>
    );
  }
  return (
    <Button
      onClick={state === "on" ? disable : enable}
      disabled={pending}
      aria-pressed={state === "on"}
      size={compact ? "md" : "lg"}
      variant={state === "on" ? "outline" : "secondary"}
      icon={state === "on" ? <CheckIcon width={18} height={18} className="text-success" /> : <BellIcon width={18} height={18} />}
    >
      {state === "on" ? "Đang nhận thông báo" : "Bật thông báo tập mới"}
    </Button>
  );
}
