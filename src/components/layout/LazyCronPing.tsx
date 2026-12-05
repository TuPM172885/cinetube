"use client";
// Pings POST /api/tick once in a while from page views, so the RSS check runs about hourly without an
// external scheduler (see src/lib/sync/lazy-cron.ts). Renders nothing; throttled per browser.
import { useEffect } from "react";

const STORAGE_KEY = "cinetube:tick";
const MIN_GAP_MS = 10 * 60 * 1000;

export default function LazyCronPing() {
  useEffect(() => {
    try {
      const last = Number(localStorage.getItem(STORAGE_KEY) ?? 0);
      if (Date.now() - last < MIN_GAP_MS) return;
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Storage blocked (private mode): still ping; the server-side claim keeps it cheap.
    }
    if (!navigator.sendBeacon?.("/api/tick")) {
      fetch("/api/tick", { method: "POST", keepalive: true }).catch(() => {});
    }
  }, []);
  return null;
}
