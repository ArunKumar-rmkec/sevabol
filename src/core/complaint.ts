import type { ComplaintInfo, Lang } from './types';

export interface AreaEntry {
  area: string;
  areaTa: string;
  areaHi: string;
  aliases: string[];
}

export const KNOWN_AREAS: readonly AreaEntry[] = [
  {
    area: 'Anna Nagar',
    areaTa: 'அண்ணா நகர்',
    areaHi: 'अन्ना नगर',
    aliases: ['anna nagar', 'annanagar', 'அண்ணா நகர்', 'அண்ணாநகர்', 'अन्ना नगर'],
  },
  {
    area: 'T. Nagar',
    areaTa: 'தி. நகர்',
    areaHi: 'टी. नगर',
    aliases: [
      't. nagar',
      't nagar',
      'tnagar',
      'thyagaraya nagar',
      'தி. நகர்',
      'தி நகர்',
      'தியாகராய நகர்',
      'टी. नगर',
      'टी नगर',
    ],
  },
  {
    area: 'Adyar',
    areaTa: 'அடையாறு',
    areaHi: 'अड्यार',
    aliases: ['adyar', 'adaiyar', 'அடையாறு', 'அடையார்', 'अड्यार', 'अदयार'],
  },
  {
    area: 'Madurai',
    areaTa: 'மதுரை',
    areaHi: 'मदुरै',
    aliases: ['madurai', 'மதுரை', 'मदुरै', 'मदुरई'],
  },
  {
    area: 'Coimbatore',
    areaTa: 'கோயம்புத்தூர்',
    areaHi: 'कोयंबटूर',
    aliases: ['coimbatore', 'kovai', 'கோயம்புத்தூர்', 'கோவை', 'कोयंबटूर', 'कोयम्बटूर'],
  },
];

export interface ResolvedArea {
  area: string;
  areaTa?: string;
  areaHi?: string;
}

/**
 * Matches one of the mock Tamil Nadu localities in Tamil, Hindi, or English.
 */
export function matchKnownArea(utterance: string): ResolvedArea | null {
  const lower = utterance.normalize('NFC').toLowerCase().trim();
  if (!lower) return null;

  for (const entry of KNOWN_AREAS) {
    for (const alias of entry.aliases) {
      if (lower.includes(alias)) {
        return { area: entry.area, areaTa: entry.areaTa, areaHi: entry.areaHi };
      }
    }
  }
  return null;
}

/**
 * Resolves an area/locality from user speech: matches known areas first,
 * otherwise cleans and accepts free-text words in any script.
 */
export function resolveAreaInput(utterance: string): ResolvedArea | null {
  const matched = matchKnownArea(utterance);
  if (matched) return matched;

  const cleaned = utterance
    .normalize('NFC')
    .trim()
    .replace(/^(?:my\s+area\s+is|area\s+is|locality\s+is|in|at|from)\s+/i, '')
    .replace(/^(?:என்\s+பகுதி|பகுதி)\s+/u, '')
    .replace(/^(?:मेरा\s+इलाका|इलाका)\s+/u, '')
    .replace(/^[.,!?;:'"()\-–—]+|[.,!?;:'"()\-–—]+$/g, '')
    .trim();

  if (!cleaned || !/[\p{L}\p{N}]/u.test(cleaned)) return null;
  return { area: cleaned };
}

export function localizeArea(area: ResolvedArea, lang: Lang): string {
  if (lang === 'ta') return area.areaTa || area.area;
  if (lang === 'hi') return area.areaHi || area.area;
  return area.area;
}

const ETA_OPTIONS = ['2 hours', '90 minutes', '3 hours'] as const;

function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministic pure ticket generator (e.g. "TN-PC-48213") from area and sequence count.
 */
export function generateComplaintTicket(area: string, historyLength = 0): string {
  const h = hashString(area.trim().toLowerCase());
  const digits = ((h + historyLength * 131) % 90000) + 10000;
  return `TN-PC-${digits}`;
}

export function createComplaintRecord(
  areaInput: ResolvedArea,
  historyLength = 0,
): ComplaintInfo {
  const h = hashString(areaInput.area.trim().toLowerCase());
  return {
    ticketNumber: generateComplaintTicket(areaInput.area, historyLength),
    area: areaInput.area,
    areaTa: areaInput.areaTa,
    areaHi: areaInput.areaHi,
    status: 'registered',
    estimatedRestoration: ETA_OPTIONS[h % ETA_OPTIONS.length],
  };
}
