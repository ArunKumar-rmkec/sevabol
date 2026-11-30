import { expect, test } from '@playwright/test';

test.describe('PWA offline & manifest checks', () => {
  test('registers service worker, slims precache to app shell, runtime-caches fonts, and loads offline', async ({
    context,
    page,
  }) => {
    await page.goto('./?demo=1');

    // Wait for service worker registration and active controller
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swReady).toBe(true);

    // Ensure the page is controlled by the service worker before checking caches/offline
    await page.reload();
    const hasController = await page.evaluate(() =>
      Boolean(navigator.serviceWorker.controller),
    );
    expect(hasController).toBe(true);

    // Verify sw.js bumps CACHE_VERSION and precaches only JS/CSS build assets (no font subsets)
    const swSource = await page.evaluate(async () => {
      const res = await fetch('./sw.js');
      return res.text();
    });
    expect(swSource).toContain("CACHE_VERSION = 'sevabol-v4-");
    const buildAssetsMatch = swSource.match(/const BUILD_ASSETS = (\[.*?\]);/);
    expect(buildAssetsMatch).not.toBeNull();
    const precachedBuildAssets = JSON.parse(buildAssetsMatch![1]) as string[];
    expect(precachedBuildAssets.length).toBe(2);
    expect(precachedBuildAssets.some((a) => a.endsWith('.js'))).toBe(true);
    expect(precachedBuildAssets.some((a) => a.endsWith('.css'))).toBe(true);
    expect(precachedBuildAssets.some((a) => /\.(?:woff2?|woff)$/i.test(a))).toBe(false);

    // Verify cache contains app shell + only runtime-used fonts (far fewer than all 112 font files)
    // and never runtime-caches navigation URLs with query strings (e.g. ?demo=1)
    const cachedInfo = await page.evaluate(async () => {
      const keys = await caches.keys();
      const v4Key = keys.find((k) => k.startsWith('sevabol-v4-'));
      if (!v4Key) return { v4Key: null, urls: [] as string[], searches: [] as string[] };
      const cache = await caches.open(v4Key);
      const reqs = await cache.keys();
      return {
        v4Key,
        urls: reqs.map((r) => new URL(r.url).pathname),
        searches: reqs.map((r) => new URL(r.url).search).filter(Boolean),
      };
    });
    const pagePathname = new URL(page.url()).pathname;
    const basePath = pagePathname.endsWith('/') ? pagePathname : `${pagePathname}/`;

    expect(cachedInfo.v4Key).not.toBeNull();
    expect(cachedInfo.searches).toEqual([]);
    expect(cachedInfo.urls).toContain(`${basePath}index.html`);
    expect(cachedInfo.urls).toContain(`${basePath}manifest.webmanifest`);
    expect(cachedInfo.urls).toContain(`${basePath}icons/icon-192.png`);
    expect(cachedInfo.urls.some((u) => u.endsWith('.js'))).toBe(true);
    expect(cachedInfo.urls.some((u) => u.endsWith('.css'))).toBe(true);
    const cachedFonts = cachedInfo.urls.filter((u) => /\.(?:woff2?|woff)$/i.test(u));
    expect(cachedFonts.length).toBeGreaterThan(0);
    expect(cachedFonts.length).toBeLessThan(20);

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByTestId('lang-ta')).toBeVisible();
    await expect(page.getByTestId('demo-input')).toBeVisible();
  });
});
