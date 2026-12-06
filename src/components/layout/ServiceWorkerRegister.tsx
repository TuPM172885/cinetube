"use client";
// Registers public/sw.js for every visitor (production only), once the page is idle, so phones get
// the offline page instead of the browser's error screen. Push notifications still need the user's
// opt-in (PushToggle registers the same worker). Renders nothing.
import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* unsupported context (private mode, http): the site works without it */
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(register, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(register, 3000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
