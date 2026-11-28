#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(process.cwd(), 'public/icons');
fs.mkdirSync(OUT_DIR, { recursive: true });

// CRC32 table for PNG chunk encoding
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return Math.hypot(px - cx, py - cy);
}

function distToCapsule(px, py, ax, ay, bx, by, r) {
  return distToSegment(px, py, ax, ay, bx, by) - r;
}

function distToRoundedRect(px, py, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(px - cx) - (halfW - radius);
  const dy = Math.abs(py - cy) - (halfH - radius);
  const qx = Math.max(dx, 0);
  const qy = Math.max(dy, 0);
  return Math.hypot(qx, qy) + Math.min(Math.max(dx, dy), 0) - radius;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendColor(bg, fg, alpha) {
  return [
    Math.round(lerp(bg[0], fg[0], alpha)),
    Math.round(lerp(bg[1], fg[1], alpha)),
    Math.round(lerp(bg[2], fg[2], alpha)),
    255,
  ];
}

function renderIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const bgDark = [8, 15, 30]; // #080f1e
  const greenTop = [16, 185, 129]; // #10b981
  const greenBottom = [5, 150, 105]; // #059669
  const glyphColor = [3, 21, 16]; // #031510

  // Keep maskable icon artwork well inside the 80% safe zone
  const glyphScale = maskable ? 0.72 : 0.84;
  const cx = size / 2;
  const cy = size / 2;
  const unit = size * glyphScale;

  // Mic geometry in pixel coordinates
  const micRadius = unit * 0.125;
  const micTopY = cy - unit * 0.22;
  const micBotY = cy - unit * 0.01;
  const cradleY = cy - unit * 0.01;
  const cradleRadius = unit * 0.235;
  const strokeHalf = Math.max(2, unit * 0.04);
  const stemTopY = cradleY + cradleRadius;
  const stemBotY = cy + unit * 0.34;
  const baseHalfW = unit * 0.14;

  for (let y = 0; y < size; y++) {
    const gradT = y / (size - 1);
    const green = [
      Math.round(lerp(greenTop[0], greenBottom[0], gradT)),
      Math.round(lerp(greenTop[1], greenBottom[1], gradT)),
      Math.round(lerp(greenTop[2], greenBottom[2], gradT)),
    ];

    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;

      let baseColor = green;
      if (!maskable) {
        const cardDist = distToRoundedRect(
          px,
          py,
          cx,
          cy,
          size * 0.45,
          size * 0.45,
          size * 0.2,
        );
        const cardAlpha = Math.max(0, Math.min(1, 0.5 - cardDist));
        baseColor = [
          Math.round(lerp(bgDark[0], green[0], cardAlpha)),
          Math.round(lerp(bgDark[1], green[1], cardAlpha)),
          Math.round(lerp(bgDark[2], green[2], cardAlpha)),
        ];
      }

      // 1. Filled mic capsule
      const dMic = distToCapsule(px, py, cx, micTopY, cx, micBotY, micRadius);

      // 2. Cradle U-arc (lower half of circle + vertical tips)
      let dArc = 1e9;
      if (py >= cradleY) {
        dArc = Math.abs(Math.hypot(px - cx, py - cradleY) - cradleRadius) - strokeHalf;
      } else {
        const dLeftTip = Math.hypot(px - (cx - cradleRadius), py - cradleY) - strokeHalf;
        const dRightTip = Math.hypot(px - (cx + cradleRadius), py - cradleY) - strokeHalf;
        dArc = Math.min(dLeftTip, dRightTip);
      }

      // 3. Stand stem
      const dStem = distToCapsule(px, py, cx, stemTopY, cx, stemBotY, strokeHalf);

      // 4. Stand base
      const dBase = distToCapsule(
        px,
        py,
        cx - baseHalfW,
        stemBotY,
        cx + baseHalfW,
        stemBotY,
        strokeHalf,
      );

      const dGlyph = Math.min(dMic, dArc, dStem, dBase);
      const glyphAlpha = Math.max(0, Math.min(1, 0.5 - dGlyph));
      const [r, g, b, a] = blendColor(baseColor, glyphColor, glyphAlpha);

      const idx = (y * size + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }

  return encodePng(size, size, rgba);
}

const specs = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-512-maskable.png', size: 512, maskable: true },
];

for (const spec of specs) {
  const outPath = path.join(OUT_DIR, spec.file);
  const png = renderIcon(spec.size, spec.maskable);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${outPath} (${png.length} bytes)`);
}
