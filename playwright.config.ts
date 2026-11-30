import { defineConfig } from '@playwright/test';

function normalizeBase(raw?: string): string {
  const value = (raw ?? '/sevabol/').trim() || '/';
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const basePath = normalizeBase(process.env.VITE_BASE);
const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL;
const normalizedBaseUrl = externalBaseUrl
  ? externalBaseUrl.endsWith('/')
    ? externalBaseUrl
    : `${externalBaseUrl}/`
  : `http://localhost:4173${basePath}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: {
    timeout: 8_000,
  },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: normalizedBaseUrl,
    trace: 'on-first-retry',
  },
  webServer: externalBaseUrl
    ? undefined
    : {
        command: 'npm run preview -- --port 4173 --strictPort',
        url: `http://localhost:4173${basePath}`,
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
