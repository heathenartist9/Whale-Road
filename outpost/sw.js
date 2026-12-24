const CACHE = "iceland-outpost-v1";
const SCOPE_PATH = "/Whale-Road/outpost/";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./events.js",
  "./game.js",
  "./manifest.json",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./art/title.webp",
  "./art/settlement_calm.webp",
  "./art/settlement_blizzard.webp",
  "./art/settlement_aurora.webp",
  "./art/sea_fishing.webp",
  "./art/driftwood_shore.webp",
  "./art/hot_spring.webp",
  "./art/hidden_folk.webp",
  "./art/mountain_troll.webp",
  "./art/yule_cat.webp",
  "./art/sea_monster.webp",
  "./art/raiders_ship.webp",
  "./art/hearth_council.webp",
  "./art/spring_thaw.webp",
];

function inOutpostScope(url) {
  const path = url.pathname;
  if (path.indexOf("/outpost/") !== -1) return true;
  if (path.endsWith("/outpost") || path.endsWith("/outpost/")) return true;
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
          .filter((key) => key.startsWith("iceland-outpost-") && key !== CACHE)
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
  if (!inOutpostScope(url)) return;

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
