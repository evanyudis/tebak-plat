/* Scope is /tebak-plat only. Cache the game shell and its loaded assets, never API calls. */
const CACHE = "tebak-plat-v1";
const BASE = "/tebak-plat";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(BASE)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("tebak-plat-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  const page = event.request.mode === "navigate" && url.pathname === BASE;
  const asset = url.pathname.startsWith("/_next/static/");
  if (!page && !asset) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (asset) {
        const hit = await cache.match(event.request);
        if (hit) return hit;
      }
      try {
        const response = await fetch(event.request);
        if (response.ok)
          await cache.put(page ? BASE : event.request, response.clone());
        return response;
      } catch (error) {
        const hit = await cache.match(page ? BASE : event.request);
        if (hit) return hit;
        throw error;
      }
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_GAME_ASSETS") return;
  const assets = (event.data.urls ?? []).filter((url) => {
    try {
      const parsed = new URL(url);
      return (
        parsed.origin === self.location.origin &&
        parsed.pathname.startsWith("/_next/static/")
      );
    } catch {
      return false;
    }
  });
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(assets.map((url) => cache.add(url)))),
  );
});
