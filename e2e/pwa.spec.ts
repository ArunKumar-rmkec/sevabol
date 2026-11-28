import { expect, test } from '@playwright/test';

test.describe('PWA offline & manifest checks', () => {
  test('registers service worker, precaches assets, and loads offline on reload', async ({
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

    // Ensure the page is controlled by the service worker before going offline
    await page.reload();
    const hasController = await page.evaluate(() =>
      Boolean(navigator.serviceWorker.controller),
    );
    expect(hasController).toBe(true);

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByTestId('lang-ta')).toBeVisible();
    await expect(page.getByTestId('demo-input')).toBeVisible();
  });
});
