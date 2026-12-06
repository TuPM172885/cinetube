"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { makeToast, toastReducer, type Toast, type ToastInput, type ToastTone } from "./toast-state";
import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from "./Icons";
import { cx } from "./cx";

type ToastApi = { toast: (input: ToastInput) => number; dismiss: (id: number) => void };

const ToastContext = createContext<ToastApi | null>(null);

/** Mounted once in the root layout. Renders the polite live region in the bottom corner. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => dispatch({ type: "dismiss", id }), []);
  const toast = useCallback((input: ToastInput) => {
    const id = nextId.current++;
    dispatch({ type: "add", toast: makeToast(id, input) });
    return id;
  }, []);
  const api = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="region"
        aria-label="Thông báo"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:items-end md:p-6"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** `const { toast } = useToast(); toast({ title: "Đã lưu", tone: "success" })`. */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const TONE_STYLE: Record<ToastTone, { icon: ReactNode; cls: string }> = {
  neutral: { icon: <InfoIcon width={18} height={18} />, cls: "text-foreground" },
  info: { icon: <InfoIcon width={18} height={18} />, cls: "text-info" },
  success: { icon: <CheckIcon width={18} height={18} />, cls: "text-success" },
  danger: { icon: <AlertIcon width={18} height={18} />, cls: "text-danger" },
};

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const paused = useRef(false);

  useEffect(() => {
    if (toast.durationMs === 0) return;
    let remaining = toast.durationMs;
    let last = Date.now();
    const tick = window.setInterval(() => {
      const now = Date.now();
      if (!paused.current) remaining -= now - last;
      last = now;
      if (remaining <= 0) onDismiss(toast.id);
    }, 250);
    return () => window.clearInterval(tick);
  }, [toast.id, toast.durationMs, onDismiss]);

  const tone = TONE_STYLE[toast.tone];
  return (
    <div
      role={toast.tone === "danger" ? "alert" : "status"}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      className="pointer-events-auto flex w-full max-w-sm animate-slide-up items-start gap-3 rounded-2xl border border-line bg-surface-2/95 p-4 shadow-pop backdrop-blur"
    >
      <span className={cx("mt-0.5 shrink-0", tone.cls)}>{tone.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{toast.title}</p>
        {toast.description ? <p className="mt-0.5 text-sm text-muted">{toast.description}</p> : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Đóng thông báo"
        className="-m-2 grid size-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-foreground"
      >
        <CloseIcon width={16} height={16} />
      </button>
    </div>
  );
}
