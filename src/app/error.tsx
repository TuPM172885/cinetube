"use client"; // Error boundaries must be Client Components

import { Button, ButtonLink } from "@/components/ui/Button";
import { AlertIcon } from "@/components/ui/Icons";

// Catches unexpected render errors below the root layout (DB down, bad data...) so the
// header/footer stay usable. The digest matches the server log line; never show raw messages.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <section role="alert" className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-24 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-danger/15 text-danger">
        <AlertIcon width={30} height={30} />
      </span>
      <h1 className="text-title font-extrabold text-foreground">Đã có lỗi xảy ra</h1>
      <p className="text-muted">Máy chủ gặp sự cố khi tải trang này. Bạn thử lại sau giây lát nhé.</p>
      {digest ? <p className="text-xs text-subtle">Mã lỗi: {digest}</p> : null}
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>Thử lại</Button>
        <ButtonLink href="/" variant="outline">
          Về trang chủ
        </ButtonLink>
      </div>
    </section>
  );
}
