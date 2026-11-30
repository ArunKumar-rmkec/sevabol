import { describe, expect, it } from 'vitest';
import swSource from '../../public/sw.js?raw';
import mainSource from '../main.tsx?raw';

describe('service worker staleness safeguards', () => {
  it('uses network-first no-store shell caching and v4 cache version in public/sw.js', () => {
    expect(swSource).toContain("const CACHE_VERSION = 'sevabol-v4-20261130';");
    expect(swSource).not.toContain('cache.addAll');
    expect(swSource).toContain("cache: 'no-store'");
    expect(swSource).toContain('self.skipWaiting()');
    expect(swSource).toContain('self.clients.claim()');
    expect(swSource).toContain("request.mode === 'navigate'");
    expect(swSource).toContain('!url.search');
    expect(swSource).toContain('ignoreSearch: true');
  });

  it('guards controllerchange single-reload with sessionStorage and prior controller check in src/main.tsx', () => {
    expect(mainSource).toContain('controllerchange');
    expect(mainSource).toContain('navigator.serviceWorker.controller');
    expect(mainSource).toContain('sessionStorage');
    expect(mainSource).toContain('window.location.reload()');
  });
});
