/** Shared text helpers for the intent detector and the dialog. */

export function wordCount(text: string): number {
  const cleaned = text
    .replace(/['’]/g, '')
    .replace(/[-‐‑‒–—]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}₹]+/gu, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function normalizeUtterance(text: string): string {
  return text.normalize('NFKC').replace(/['’]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function tokenize(text: string): string[] {
  const normalized = text.normalize('NFKC').replace(/['’]/g, '').toLowerCase();
  return normalized
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-token match for Latin and for Tamil / Devanagari. */
export function hasCue(text: string, cue: string): boolean {
  const hay = normalizeUtterance(text);
  const needle = normalizeUtterance(cue);
  if (!needle) return false;
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}])${escapeRegExp(needle)}(?![\\p{L}\\p{M}\\p{N}])`,
    'u',
  );
  return pattern.test(hay);
}

export function countCues(text: string, cues: readonly string[]): number {
  let hits = 0;
  for (const cue of cues) {
    if (hasCue(text, cue)) hits += 1;
  }
  return hits;
}
