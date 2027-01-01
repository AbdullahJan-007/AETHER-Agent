// AETHER service worker v3 — Network-Only for HTML/JS/CSS to prevent stale UI.
const CACHE_NAME = "aether-shell-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", () => {
  // Always hit network directly for live, fresh deployments
});
