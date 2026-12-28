const CACHE = "ashmark-v1";
const SCOPE_PATH = "/Whale-Road/stealth/";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./js/audio.js",
  "./js/levels.js",
  "./js/engine.js",
  "./js/app.js",
  "./art/manifest.json",
  "./art/title.webp",
  "./art/level_1_docks.webp",
  "./art/level_2_distillery.webp",
  "./art/level_3_tenements.webp",
  "./art/level_4_bathhouse.webp",
  "./art/level_5_manor.webp",
  "./art/level_6_lighthouse.webp",
  "./art/victory_ghost.webp",
  "./art/victory_chaos.webp",
  "./art/caught.webp",
  "./art/target_1.webp",
  "./art/target_2.webp",
  "./art/target_3.webp",
  "./art/target_4.webp",
  "./art/target_5.webp",
  "./art/target_6.webp",
  "./art/hero.webp",
  "./art/mentor.webp",
  "./art/guard.webp",
  "./art/void_stranger.webp"
];

function inScope(url) {
  const path = url.pathname;
  if (path.indexOf("/stealth/") !== -1) return true;
  if (path.endsWith("/stealth") || path.endsWith("/stealth/")) return true;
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
        keys.filter((key) => key.startsWith("ashmark-") && key !== CACHE).map((key) => caches.delete(key))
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
  if (!inScope(url)) return;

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
