const CACHE_VERSION = 'sevabol-v4-20261130';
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

function isShellOrNavigation(request, url) {
  if (request.mode === 'navigate') return true;
  return (
    url.pathname === BASE_PATH ||
    url.pathname === `${BASE_PATH}index.html` ||
    url.pathname === `${BASE_PATH}manifest.webmanifest`
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(async (cache) => {
        await Promise.all(
          PRECACHE_URLS.map(async (url) => {
            const isShell = APP_SHELL_ASSETS.includes(url);
            const req = isShell
              ? new Request(url, { cache: 'no-store' })
              : new Request(url);
            const res = await fetch(req);
            if (!res.ok) {
              throw new Error(`Failed to precache ${url}: ${res.status}`);
            }
            await cache.put(url, res);
          }),
        );
      })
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

  // Network-first for navigations and app shell (index.html, manifest)
  if (isShellOrNavigation(request, url)) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(new Request(url.href, { cache: 'no-store' }));
          if (response && response.ok && response.type === 'basic' && !url.search) {
            const copy = response.clone();
            const cache = await caches.open(CACHE_VERSION);
            await cache.put(request, copy);
          }
          return response;
        } catch {
          if (request.mode === 'navigate' || url.pathname === BASE_PATH || url.pathname === `${BASE_PATH}index.html`) {
            return (
              (await caches.match(`${BASE_PATH}index.html`, { ignoreSearch: true })) ||
              (await caches.match(BASE_PATH, { ignoreSearch: true })) ||
              Response.error()
            );
          }
          return (
            (await caches.match(request, { ignoreSearch: true })) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  // Cache-first for hashed /assets/ and remaining same-origin static files
  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (
          response &&
          response.ok &&
          response.type === 'basic' &&
          !url.search &&
          (isFontAsset(url) || url.pathname.startsWith(BASE_PATH))
        ) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_VERSION);
          await cache.put(request, copy);
        }
        return response;
      } catch {
        const ignoreSearchMatch = await caches.match(request, { ignoreSearch: true });
        return ignoreSearchMatch || Response.error();
      }
    }),
  );
});
