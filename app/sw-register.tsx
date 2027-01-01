"use client";

import { useEffect } from "react";

/**
 * Purges legacy v1/v2 cache-first service workers so users always see the latest
 * deployed UI immediately without manual browser cache clearing.
 */
export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("caches" in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith("aether-shell-v1") || k.startsWith("aether-shell-v2"))
              .map((k) => caches.delete(k))
          )
        )
        .catch(() => {});
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
  }, []);

  return null;
}
