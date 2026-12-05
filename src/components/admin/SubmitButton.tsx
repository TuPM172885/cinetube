"use client";
// Submit button that shows the enclosing form's pending state (works inside server-rendered forms).
import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/Button";

export default function SubmitButton({
  spinner = true,
  ...props
}: Omit<ComponentProps<typeof Button>, "type" | "loading"> & {
  /** false: only disable while pending (for a secondary button next to the main one). */
  spinner?: boolean;
}) {
  const { pending } = useFormStatus();
  return spinner ? <Button {...props} type="submit" loading={pending} /> : <Button {...props} type="submit" disabled={pending || props.disabled} />;
}
