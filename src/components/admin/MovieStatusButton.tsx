"use client";
import { useActionState, useEffect, useRef } from "react";
import { setMovieStatusAction, type ActionResult } from "@/app/admin/actions";
import { MOVIE_STATUS } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

/**
 * "Ẩn" / "Hiện" toggle for one movie. `blockReason` (from publishBlockReason) disables "Hiện" with an
 * explanatory title; the server action enforces the same rule.
 */
export default function MovieStatusButton({
  movieId,
  hidden,
  blockReason,
}: {
  movieId: string;
  hidden: boolean;
  blockReason: string | null;
}) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(setMovieStatusAction, null);
  const { toast } = useToast();
  const lastShown = useRef<ActionResult>(null);

  // Each action run yields a new state object: announce it once.
  useEffect(() => {
    if (!state || state === lastShown.current) return;
    lastShown.current = state;
    toast({ title: state.ok ? "Đã cập nhật phim" : "Không cập nhật được", description: state.message, tone: state.ok ? "success" : "danger" });
  }, [state, toast]);

  const disabled = hidden && blockReason !== null;
  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="movieId" value={movieId} />
      <input type="hidden" name="status" value={hidden ? MOVIE_STATUS.ACTIVE : MOVIE_STATUS.HIDDEN} />
      <Button
        type="submit"
        size="sm"
        variant={hidden ? "primary" : "outline"}
        loading={pending}
        disabled={disabled}
        title={hidden && blockReason ? blockReason : undefined}
      >
        {hidden ? "Hiện" : "Ẩn"}
      </Button>
    </form>
  );
}
