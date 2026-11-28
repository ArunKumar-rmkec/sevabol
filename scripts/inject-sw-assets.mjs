#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');
const swPath = path.join(distDir, 'sw.js');

if (!fs.existsSync(swPath)) {
  console.warn('dist/sw.js not found; skipping precache asset injection');
  process.exit(0);
}

const assets = fs.existsSync(assetsDir)
  ? fs
      .readdirSync(assetsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(?:js|css)$/i.test(entry.name))
      .map((entry) => `/sevabol/assets/${entry.name}`)
      .sort()
  : [];

const swContent = fs.readFileSync(swPath, 'utf8');
const updated = swContent.replace(
  '/* __PRECACHE_ASSETS__ */ []',
  JSON.stringify(assets),
);

fs.writeFileSync(swPath, updated, 'utf8');
console.log(`Injected ${assets.length} hashed build assets into dist/sw.js`);
