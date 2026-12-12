export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededRng(seedStr: string): () => number {
  return mulberry32(hashString(seedStr));
}

export function pickSeeded<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * items.length);
  return items[Math.min(items.length - 1, Math.max(0, idx))];
}

export function shuffleSeeded<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function pickWeightedSeeded<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  rng: () => number
): T {
  let totalWeight = 0;
  for (let i = 0; i < items.length; i++) {
    totalWeight += Math.max(0, getWeight(items[i]));
  }
  if (totalWeight <= 0) {
    return pickSeeded(items, rng);
  }
  let threshold = rng() * totalWeight;
  for (let i = 0; i < items.length; i++) {
    threshold -= Math.max(0, getWeight(items[i]));
    if (threshold <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function shuffleWeightedSeeded<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  rng: () => number
): T[] {
  return items
    .map((item) => {
      const w = Math.max(1e-6, getWeight(item));
      const u = Math.max(1e-9, rng());
      return { item, key: Math.pow(u, 1 / w) };
    })
    .sort((a, b) => b.key - a.key)
    .map((entry) => entry.item);
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export type CardinalDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export interface BearingResult {
  degrees: number;
  cardinal: CardinalDirection;
  arrow: string;
}

const CARDINALS: readonly CardinalDirection[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ARROWS: Record<CardinalDirection, string> = {
  N: '↑',
  NE: '↗',
  E: '→',
  SE: '↘',
  S: '↓',
  SW: '↙',
  W: '←',
  NW: '↖',
};

export function compassBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): BearingResult {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  const degrees = (toDeg(θ) + 360) % 360;
  const index = Math.round(degrees / 45) % 8;
  const cardinal = CARDINALS[index];
  return {
    degrees: Math.round(degrees),
    cardinal,
    arrow: ARROWS[cardinal],
  };
}

export function proximityPercent(distanceKm: number, maxEarthHalfKm = 20000): number {
  if (distanceKm <= 0) return 100;
  const pct = Math.max(0, Math.min(99, Math.round((1 - distanceKm / maxEarthHalfKm) * 100)));
  return pct;
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`\-_.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

export interface FuzzyMatch<T> {
  item: T;
  score: number;
  matchedTerm: string;
}

export function fuzzySearch<T>(
  query: string,
  items: readonly T[],
  getTerms: (item: T) => string[],
  limit = 8
): FuzzyMatch<T>[] {
  const q = normalizeText(query);
  if (!q) return [];

  const matches: FuzzyMatch<T>[] = [];
  for (const item of items) {
    const terms = getTerms(item);
    let bestScore = Infinity;
    let bestTerm = terms[0] ?? '';

    for (const rawTerm of terms) {
      const t = normalizeText(rawTerm);
      if (!t) continue;

      let score = Infinity;
      if (t === q) {
        score = 0;
      } else if (t.startsWith(q)) {
        score = 1 + (t.length - q.length) * 0.01;
      } else if (t.split(' ').some((w) => w.startsWith(q))) {
        score = 2 + t.length * 0.01;
      } else if (t.includes(q)) {
        score = 4 + t.indexOf(q) * 0.05;
      } else {
        const maxDist = q.length <= 3 ? 1 : q.length <= 6 ? 2 : 3;
        const dist = levenshtein(q, t.slice(0, Math.min(t.length, q.length + 3)));
        const fullDist = levenshtein(q, t);
        const minDist = Math.min(dist, fullDist);
        if (minDist <= maxDist) {
          score = 6 + minDist * 2 + Math.abs(t.length - q.length) * 0.05;
        }
      }

      if (score < bestScore) {
        bestScore = score;
        bestTerm = rawTerm;
      }
    }

    if (bestScore < Infinity) {
      matches.push({ item, score: bestScore, matchedTerm: bestTerm });
    }
  }

  matches.sort((a, b) => a.score - b.score);
  return matches.slice(0, limit);
}

const JOIN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes 0/O, 1/I

export function generateJoinCode(rng?: () => number): string {
  const rand = rng ?? Math.random;
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += JOIN_ALPHABET[Math.floor(rand() * JOIN_ALPHABET.length)];
  }
  return code;
}

export function getTodayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}
