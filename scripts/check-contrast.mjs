#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const cssPath = path.resolve(process.cwd(), 'src/index.css');
const css = fs.readFileSync(cssPath, 'utf8');

function parseCssVars(source) {
  const vars = {};
  const re = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    vars[match[1]] = match[2];
  }
  return vars;
}

function hexToRgb(hex) {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function blendRgbaOver(fgHex, alpha, bgHex) {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  return {
    r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
    g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
    b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
  };
}

function linearize(channel) {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(rgb) {
  return (
    0.2126 * linearize(rgb.r) +
    0.7152 * linearize(rgb.g) +
    0.0722 * linearize(rgb.b)
  );
}

function contrastRatio(fgRgb, bgRgb) {
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(bgRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const vars = parseCssVars(css);
const v = (name) => {
  if (!vars[name]) {
    throw new Error(`Missing CSS variable ${name} in src/index.css`);
  }
  return vars[name];
};

const PAIRS = [
  { name: 'Body text on --bg', fg: hexToRgb(v('--text')), bg: hexToRgb(v('--bg')), min: 4.5 },
  { name: 'Body text on --surface', fg: hexToRgb(v('--text')), bg: hexToRgb(v('--surface')), min: 4.5 },
  { name: 'Body text on --surface-alt', fg: hexToRgb(v('--text')), bg: hexToRgb(v('--surface-alt')), min: 4.5 },
  { name: 'Muted text on --bg', fg: hexToRgb(v('--muted')), bg: hexToRgb(v('--bg')), min: 4.5 },
  { name: 'Muted text on --surface', fg: hexToRgb(v('--muted')), bg: hexToRgb(v('--surface')), min: 4.5 },
  { name: 'Muted text on --surface-alt', fg: hexToRgb(v('--muted')), bg: hexToRgb(v('--surface-alt')), min: 4.5 },
  { name: 'Accent label on --surface', fg: hexToRgb(v('--accent')), bg: hexToRgb(v('--surface')), min: 4.5 },
  { name: 'Accent label on .reply-card', fg: hexToRgb(v('--accent')), bg: hexToRgb('#132542'), min: 4.5 },
  { name: 'Dark text on --accent button', fg: hexToRgb('#031510'), bg: hexToRgb(v('--accent')), min: 4.5 },
  { name: 'Dark text on --accent-strong', fg: hexToRgb('#031510'), bg: hexToRgb(v('--accent-strong')), min: 3.0 },
  { name: 'Hands-free ON pill', fg: hexToRgb('#34d399'), bg: blendRgbaOver('#10b981', 0.14, v('--surface')), min: 4.5 },
  { name: 'Status paid pill', fg: hexToRgb('#34d399'), bg: blendRgbaOver('#10b981', 0.2, v('--surface')), min: 4.5 },
  { name: 'Status unpaid pill', fg: hexToRgb('#fca5a5'), bg: blendRgbaOver('#f87171', 0.2, v('--surface')), min: 4.5 },
  { name: 'Status pending pill', fg: hexToRgb(v('--warn')), bg: blendRgbaOver('#fbbf24', 0.2, v('--surface')), min: 4.5 },
  { name: 'SMS badge text', fg: hexToRgb('#34d399'), bg: blendRgbaOver('#10b981', 0.16, v('--surface')), min: 4.5 },
  { name: 'Keypad alt button text', fg: hexToRgb(v('--warn')), bg: hexToRgb('#1b2438'), min: 4.5 },
  { name: 'Voice banner warning text', fg: hexToRgb(v('--warn')), bg: blendRgbaOver('#fbbf24', 0.14, v('--bg')), min: 4.5 },
  { name: 'Mic error denied/network text', fg: hexToRgb('#fecaca'), bg: blendRgbaOver('#f87171', 0.12, v('--bg')), min: 4.5 },
  { name: 'Mic error no-speech text', fg: hexToRgb('#fde68a'), bg: blendRgbaOver('#fbbf24', 0.12, v('--bg')), min: 4.5 },
  { name: 'Mic error unsupported text', fg: hexToRgb('#bae6fd'), bg: blendRgbaOver('#38bdf8', 0.12, v('--bg')), min: 4.5 },
  { name: 'Chrome badge text', fg: hexToRgb('#e0f2fe'), bg: blendRgbaOver('#38bdf8', 0.22, '#17253a'), min: 4.5 },
  { name: 'Picker listening pill', fg: hexToRgb('#fdba74'), bg: blendRgbaOver('#f97316', 0.16, v('--bg')), min: 4.5 },
  { name: 'Picker speaking pill', fg: hexToRgb('#7dd3fc'), bg: blendRgbaOver('#38bdf8', 0.14, v('--bg')), min: 4.5 },
  { name: 'UPI badge/confirm button', fg: hexToRgb('#082f49'), bg: hexToRgb('#38bdf8'), min: 4.5 },
  { name: 'UPI spinner/How-It-Works title', fg: hexToRgb('#7dd3fc'), bg: hexToRgb('#12284a'), min: 4.5 },
  { name: 'Engine trace value', fg: hexToRgb('#6ee7b7'), bg: hexToRgb('#0b1426'), min: 4.5 },
  { name: 'User transcript text', fg: hexToRgb('#e2e8f0'), bg: hexToRgb('#0d1629'), min: 4.5 },
  { name: 'Mic listening icon on --listening', fg: hexToRgb('#1a0900'), bg: hexToRgb(v('--listening')), min: 3.0 },
  { name: 'Mic listening icon on #ea580c', fg: hexToRgb('#1a0900'), bg: hexToRgb('#ea580c'), min: 3.0 },
  { name: 'Mic speaking icon on #0284c7', fg: hexToRgb('#031520'), bg: hexToRgb('#0284c7'), min: 3.0 },
  { name: 'Mic error icon on #d97706', fg: hexToRgb('#1f1300'), bg: hexToRgb('#d97706'), min: 3.0 },
  { name: 'Lang card badge icon', fg: hexToRgb(v('--accent')), bg: hexToRgb('#1d3257'), min: 3.0 },
  { name: 'Focus ring on --surface', fg: hexToRgb('#fde047'), bg: hexToRgb(v('--surface')), min: 3.0 },
];

let failed = false;
console.log('WCAG AA Contrast Report (src/index.css):');
for (const pair of PAIRS) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  const ok = ratio >= pair.min;
  if (!ok) failed = true;
  console.log(
    `  ${ok ? 'PASS' : 'FAIL'}  ${ratio.toFixed(2)}:1 (min ${pair.min}:1)  ${pair.name}`,
  );
}

if (failed) {
  console.error('\nWCAG AA contrast check failed!');
  process.exit(1);
}
console.log(`\nAll ${PAIRS.length} color pairs pass WCAG AA!`);
