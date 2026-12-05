"use client";
import { useActionState } from "react";
import { setMovieStatusAction, type ActionResult } from "@/app/admin/actions";
import { MOVIE_STATUS } from "@/lib/constants";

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
  const disabled = pending || (hidden && blockReason !== null);
  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="movieId" value={movieId} />
      <input type="hidden" name="status" value={hidden ? MOVIE_STATUS.ACTIVE : MOVIE_STATUS.HIDDEN} />
      <button
        type="submit"
        disabled={disabled}
        title={hidden && blockReason ? blockReason : undefined}
        className={
          "rounded-md px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 " +
          (hidden
            ? "bg-green-700 text-white enabled:hover:bg-green-600"
            : "border border-neutral-700 text-neutral-200 enabled:hover:bg-neutral-800")
        }
      >
        {pending ? "…" : hidden ? "Hiện" : "Ẩn"}
      </button>
      {state && !state.ok && (
        <p role="alert" className="max-w-48 text-right text-xs text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
