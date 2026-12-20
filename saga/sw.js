const CACHE = "viking-saga-v5";
const SCOPE_PATH = "/Whale-Road/saga/";
const ASSETS = [
  "./",
  "./index.html",
  "./world.js",
  "./art.js",
  "./portrait.js",
  "./scenes.js",
  "./rpg.js",
  "./game.js",
  "./manifest.json",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./art/title.webp",
  "./art/portraits/manifest.json",
  "./art/portraits/portrait_m1.webp",
  "./art/portraits/portrait_m2.webp",
  "./art/portraits/portrait_m3.webp",
  "./art/portraits/portrait_m4.webp",
  "./art/portraits/portrait_m5.webp",
  "./art/portraits/portrait_m6.webp",
  "./art/portraits/portrait_m7.webp",
  "./art/portraits/portrait_m8.webp",
  "./art/portraits/portrait_f1.webp",
  "./art/portraits/portrait_f2.webp",
  "./art/portraits/portrait_f3.webp",
  "./art/portraits/portrait_f4.webp",
  "./art/portraits/portrait_f5.webp",
  "./art/portraits/portrait_f6.webp",
  "./art/portraits/portrait_f7.webp",
  "./art/portraits/portrait_f8.webp",
];

function inSagaScope(url) {
  const path = url.pathname;
  if (path.indexOf("/saga/") !== -1) return true;
  if (path.endsWith("/saga") || path.endsWith("/saga/")) return true;
  try {
    const scope = new URL(self.registration.scope);
    return path.indexOf(scope.pathname) === 0;
  } catch (err) {
    return path.indexOf(SCOPE_PATH) === 0;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(ASSETS);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("viking-saga-") && key !== CACHE)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!inSagaScope(url)) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (cached) return cached;
        if (request.mode === "navigate") {
          const fallback = (await caches.match("./index.html")) || (await caches.match("./"));
          if (fallback) return fallback;
        }
        throw error;
      }
    })()
  );
});
