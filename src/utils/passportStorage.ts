import { getTodayDateString } from '../engine/geoMath';

export const ATLAS_PASSPORT_STORAGE_KEY = 'dailyglobe_atlas_passport_v1';
export const TOTAL_SOVEREIGN_COUNTRIES = 197;

export interface PassportCountryEntry {
  count: number;
  modes: string[];
  firstMasteredAt: number;
  lastPlayed: string;
}

export type AtlasPassportMap = Record<string, PassportCountryEntry>;

export interface PassportQuickSummary {
  discoveredCount: number;
  masteredCount: number;
  totalCountries: number;
  discoveredPct: number;
}

export function loadAtlasPassport(): AtlasPassportMap {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ATLAS_PASSPORT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as AtlasPassportMap;
  } catch {
    return {};
  }
}

export function saveAtlasPassport(passport: AtlasPassportMap): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ATLAS_PASSPORT_STORAGE_KEY, JSON.stringify(passport));
  } catch {
    // Ignore localStorage quota errors
  }
}

/**
 * Passively records one or more sovereign ISO2 country codes mastered in a given game/quiz mode.
 * Emits a lightweight custom window event so the Daily Hub Passport counter stays live.
 */
export function recordCountryMastery(
  iso2Input: string | readonly string[],
  mode: string,
  dateStr = getTodayDateString()
): AtlasPassportMap {
  const list = Array.isArray(iso2Input) ? iso2Input : [iso2Input];
  const passport = loadAtlasPassport();
  const now = Date.now();
  let changed = false;

  for (const rawCode of list) {
    if (typeof rawCode !== 'string') continue;
    const code = rawCode.trim().toUpperCase();
    if (code.length !== 2) continue;

    const existing = passport[code];
    if (existing) {
      const nextModes = existing.modes.includes(mode)
        ? existing.modes
        : [...existing.modes, mode];
      passport[code] = {
        count: existing.count + 1,
        modes: nextModes,
        firstMasteredAt: existing.firstMasteredAt || now,
        lastPlayed: dateStr,
      };
    } else {
      passport[code] = {
        count: 1,
        modes: [mode],
        firstMasteredAt: now,
        lastPlayed: dateStr,
      };
    }
    changed = true;
  }

  if (changed) {
    saveAtlasPassport(passport);
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('dailyglobe:passport-updated'));
      } catch {
        // Ignore in non-DOM test environments
      }
    }
  }

  return passport;
}

/**
 * Merges an imported Atlas Passport map into local storage (used by DG1. recovery codes).
 */
export function mergeAtlasPassport(incoming: unknown): AtlasPassportMap {
  const current = loadAtlasPassport();
  if (!incoming || typeof incoming !== 'object') return current;

  const merged: AtlasPassportMap = { ...current };
  for (const [rawCode, entry] of Object.entries(incoming as Record<string, unknown>)) {
    const code = rawCode.trim().toUpperCase();
    if (code.length !== 2 || !entry || typeof entry !== 'object') continue;
    const rec = entry as Partial<PassportCountryEntry>;
    const inModes = Array.isArray(rec.modes)
      ? rec.modes.filter((m): m is string => typeof m === 'string')
      : [];
    const inCount = typeof rec.count === 'number' && Number.isFinite(rec.count) ? Math.max(1, Math.round(rec.count)) : 1;
    const inFirst = typeof rec.firstMasteredAt === 'number' ? rec.firstMasteredAt : Date.now();
    const inLast = typeof rec.lastPlayed === 'string' ? rec.lastPlayed : getTodayDateString();

    const prev = merged[code];
    if (prev) {
      const modeSet = new Set([...prev.modes, ...inModes]);
      merged[code] = {
        count: Math.max(prev.count, inCount),
        modes: Array.from(modeSet),
        firstMasteredAt: Math.min(prev.firstMasteredAt || inFirst, inFirst),
        lastPlayed: prev.lastPlayed >= inLast ? prev.lastPlayed : inLast,
      };
    } else {
      merged[code] = {
        count: inCount,
        modes: inModes,
        firstMasteredAt: inFirst,
        lastPlayed: inLast,
      };
    }
  }

  saveAtlasPassport(merged);
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('dailyglobe:passport-updated'));
    } catch {
      // Ignore in non-DOM test environments
    }
  }
  return merged;
}

export function getPassportQuickSummary(passport: AtlasPassportMap = loadAtlasPassport()): PassportQuickSummary {
  const entries = Object.values(passport);
  const discoveredCount = Math.min(TOTAL_SOVEREIGN_COUNTRIES, entries.length);
  const masteredCount = entries.filter((e) => e.modes.length >= 3 || e.count >= 5).length;
  const discoveredPct = Math.round((discoveredCount / TOTAL_SOVEREIGN_COUNTRIES) * 100);
  return {
    discoveredCount,
    masteredCount,
    totalCountries: TOTAL_SOVEREIGN_COUNTRIES,
    discoveredPct,
  };
}
