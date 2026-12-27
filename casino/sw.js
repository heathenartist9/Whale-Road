const CACHE = "grand-casino-v5";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./js/core.js",
  "./js/holdem.js",
  "./js/blackjack.js",
  "./js/craps.js",
  "./js/roulette.js",
  "./js/slots.js",
  "./js/app.js",
  "./art/portraits/manifest.json",
  "./art/portraits/expressions-manifest.json",
  "./art/portraits/dealer_1.webp",
  "./art/portraits/dealer_2.webp",
  "./art/portraits/dealer_3.webp",
  "./art/portraits/dealer_4.webp",
  "./art/portraits/dealer_5.webp",
  "./art/portraits/dealer_6.webp",
  "./art/portraits/dealer_1_deal.webp",
  "./art/portraits/dealer_1_happy.webp",
  "./art/portraits/dealer_1_bust.webp",
  "./art/portraits/dealer_2_deal.webp",
  "./art/portraits/dealer_2_happy.webp",
  "./art/portraits/dealer_2_bust.webp",
  "./art/portraits/dealer_3_deal.webp",
  "./art/portraits/dealer_3_happy.webp",
  "./art/portraits/dealer_3_bust.webp",
  "./art/portraits/dealer_4_deal.webp",
  "./art/portraits/dealer_4_happy.webp",
  "./art/portraits/dealer_4_bust.webp",
  "./art/portraits/dealer_5_deal.webp",
  "./art/portraits/dealer_5_happy.webp",
  "./art/portraits/dealer_5_bust.webp",
  "./art/portraits/dealer_6_deal.webp",
  "./art/portraits/dealer_6_happy.webp",
  "./art/portraits/dealer_6_bust.webp",
  "./art/portraits/player_1.webp",
  "./art/portraits/player_2.webp",
  "./art/portraits/player_3.webp",
  "./art/portraits/player_4.webp",
  "./art/portraits/player_5.webp",
  "./art/portraits/player_6.webp",
  "./art/portraits/player_7.webp",
  "./art/portraits/player_8.webp",
  "./art/portraits/player_1_win.webp",
  "./art/portraits/player_1_lose.webp",
  "./art/portraits/player_2_win.webp",
  "./art/portraits/player_2_lose.webp",
  "./art/portraits/player_3_win.webp",
  "./art/portraits/player_3_lose.webp",
  "./art/portraits/player_4_win.webp",
  "./art/portraits/player_4_lose.webp",
  "./art/portraits/player_5_win.webp",
  "./art/portraits/player_5_lose.webp",
  "./art/portraits/player_6_win.webp",
  "./art/portraits/player_6_lose.webp",
  "./art/portraits/player_7_win.webp",
  "./art/portraits/player_7_lose.webp",
  "./art/portraits/player_8_win.webp",
  "./art/portraits/player_8_lose.webp",
];

function inCasinoScope(url) {
  try {
    const scope = new URL(self.registration.scope);
    return url.pathname.indexOf(scope.pathname) === 0;
  } catch (err) {
    return url.pathname.indexOf("/casino/") !== -1;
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
      await Promise.all(keys.filter((key) => key.startsWith("grand-casino-") && key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!inCasinoScope(url)) return;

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
