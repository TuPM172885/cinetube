// Pure toast queue logic (no React), shared by <ToastProvider> and unit tests.

export type ToastTone = "neutral" | "success" | "danger" | "info";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Auto-dismiss after this many ms; 0 keeps it until closed. Default 4500. */
  durationMs?: number;
};

export type Toast = Required<Pick<ToastInput, "title" | "tone" | "durationMs">> & {
  id: number;
  description?: string;
};

export const MAX_TOASTS = 4;
export const DEFAULT_TOAST_MS = 4500;

export type ToastAction = { type: "add"; toast: Toast } | { type: "dismiss"; id: number };

/** Newest last; keeps at most MAX_TOASTS by dropping the oldest. */
export function toastReducer(state: Toast[], action: ToastAction): Toast[] {
  switch (action.type) {
    case "add":
      return [...state, action.toast].slice(-MAX_TOASTS);
    case "dismiss":
      return state.filter((t) => t.id !== action.id);
  }
}

export function makeToast(id: number, input: ToastInput): Toast {
  return {
    id,
    title: input.title,
    description: input.description,
    tone: input.tone ?? "neutral",
    durationMs: Math.max(0, input.durationMs ?? DEFAULT_TOAST_MS),
  };
}
