"use client";
// A <form> bound to a server action returning ActionResult; announces the result once with a toast.
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionResult } from "@/app/admin/actions";
import { useToast } from "@/components/ui/Toast";

export type FormAction = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

export default function ActionForm({
  action,
  id,
  className,
  title = "Đã lưu",
  confirmText,
  children,
}: {
  action: FormAction;
  id?: string;
  className?: string;
  /** Toast title on success. */
  title?: string;
  /** Ask before submitting (destructive actions). */
  confirmText?: string;
  /** Plain nodes only (this is a client component used from server pages); use SubmitButton for pending state. */
  children: ReactNode;
}) {
  const [state, formAction] = useActionState<ActionResult, FormData>(action, null);
  const { toast } = useToast();
  const lastShown = useRef<ActionResult>(null);

  useEffect(() => {
    if (!state || state === lastShown.current) return;
    lastShown.current = state;
    toast({ title: state.ok ? title : "Không thực hiện được", description: state.message, tone: state.ok ? "success" : "danger" });
  }, [state, toast, title]);

  return (
    <form
      id={id}
      action={formAction}
      className={className}
      onSubmit={confirmText ? (e) => !window.confirm(confirmText) && e.preventDefault() : undefined}
    >
      {children}
    </form>
  );
}
