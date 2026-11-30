#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

function normalizeBase(raw) {
  const value = (raw ?? '/sevabol/').trim() || '/';
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const basePath = normalizeBase(process.env.VITE_BASE);
const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');
const swPath = path.join(distDir, 'sw.js');
const manifestPath = path.join(distDir, 'manifest.webmanifest');

if (fs.existsSync(swPath)) {
  const assets = fs.existsSync(assetsDir)
    ? fs
        .readdirSync(assetsDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.(?:js|css)$/i.test(entry.name))
        .map((entry) => `${basePath}assets/${entry.name}`)
        .sort()
    : [];

  const swContent = fs.readFileSync(swPath, 'utf8');
  const updated = swContent
    .replace(
      /const BASE_PATH = ['"][^'"]*['"];/,
      `const BASE_PATH = ${JSON.stringify(basePath)};`,
    )
    .replace('/* __PRECACHE_ASSETS__ */ []', JSON.stringify(assets));

  fs.writeFileSync(swPath, updated, 'utf8');
  console.log(
    `Injected ${assets.length} hashed build assets into dist/sw.js (base=${basePath})`,
  );
} else {
  console.warn('dist/sw.js not found; skipping precache asset injection');
}

if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.start_url = basePath;
  manifest.scope = basePath;
  if (Array.isArray(manifest.icons)) {
    manifest.icons = manifest.icons.map((icon) => {
      if (typeof icon?.src !== 'string') return icon;
      const iconsIndex = icon.src.indexOf('icons/');
      const relativeSrc =
        iconsIndex >= 0 ? icon.src.slice(iconsIndex) : icon.src.replace(/^\/+/, '');
      return {
        ...icon,
        src: `${basePath}${relativeSrc}`,
      };
    });
  }
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`Updated dist/manifest.webmanifest for base=${basePath}`);
}
