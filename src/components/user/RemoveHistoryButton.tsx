"use client";

import { useTransition } from "react";
import { removeHistoryAction } from "@/app/me/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { CloseIcon } from "@/components/ui/Icons";

/** Removes one movie from the viewer's history (server action) and confirms with a toast. */
export default function RemoveHistoryButton({ movieId, title }: { movieId: string; title: string }) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      loading={pending}
      aria-label={`Xóa ${title} khỏi lịch sử`}
      icon={pending ? undefined : <CloseIcon width={16} height={16} />}
      onClick={() =>
        start(async () => {
          const fd = new FormData();
          fd.set("movieId", movieId);
          try {
            await removeHistoryAction(fd);
            toast({ title: "Đã xóa khỏi lịch sử", description: title });
          } catch {
            toast({ title: "Không xóa được", description: "Vui lòng thử lại.", tone: "danger" });
          }
        })
      }
    />
  );
}
