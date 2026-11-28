const CACHE_VERSION = 'sevabol-v3-20261128';
const BASE_PATH = '/sevabol/';

const APP_SHELL_ASSETS = [
  BASE_PATH,
  `${BASE_PATH}index.html`,
  `${BASE_PATH}manifest.webmanifest`,
  `${BASE_PATH}icons/icon-192.png`,
  `${BASE_PATH}icons/icon-512.png`,
  `${BASE_PATH}icons/icon-512-maskable.png`,
];

// Only main JS and CSS bundles are injected here; fonts are runtime-cached on first use.
const BUILD_ASSETS = /* __PRECACHE_ASSETS__ */ [];

const PRECACHE_URLS = Array.from(new Set([...APP_SHELL_ASSETS, ...BUILD_ASSETS]));

function isFontAsset(url) {
  return (
    url.origin === self.location.origin &&
    url.pathname.startsWith(`${BASE_PATH}assets/`) &&
    /\.(?:woff2|woff)$/i.test(url.pathname)
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache or intercept cross-origin requests
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (
          response &&
          response.ok &&
          response.type === 'basic' &&
          (isFontAsset(url) || url.pathname.startsWith(BASE_PATH))
        ) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(request, copy);
        }
        return response;
      } catch {
        if (request.mode === 'navigate') {
          return (
            (await caches.match(`${BASE_PATH}index.html`)) ||
            (await caches.match(BASE_PATH)) ||
            Response.error()
          );
        }
        const ignoreSearchMatch = await caches.match(request, { ignoreSearch: true });
        return ignoreSearchMatch || Response.error();
      }
    }),
  );
});
