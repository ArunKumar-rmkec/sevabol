import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

function normalizeBase(raw?: string): string {
  const value = (raw ?? '/sevabol/').trim() || '/';
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const nodeProcess = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process;

export default defineConfig({
  base: normalizeBase(nodeProcess?.env?.VITE_BASE),
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
});
