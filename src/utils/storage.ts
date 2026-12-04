import { GameId, Lang } from '../data/i18n';
import { DailyBundlePayload, buildDailyBundle } from '../engine/gameLogic';
import { addDaysToDateString, getTodayDateString } from '../engine/geoMath';

const KEYS = {
  PROFILE: 'atlas_spoor_profile_v1',
  PREFS: 'atlas_spoor_prefs_v1',
  DAILY_PROGRESS: 'atlas_spoor_daily_v1',
  OFFLINE_BUNDLES: 'atlas_spoor_bundles_v1',
  LEAGUES: 'atlas_spoor_leagues_v1',
  RECENT_MATCHES: 'atlas_spoor_matches_v1',
};

export interface PlayerProfile {
  userId: string;
  displayName: string;
  avatarColor: string;
}

export interface UserPrefs {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  reminderEnabled: boolean;
}

export interface DailyGameResult {
  gameId: GameId;
  date: string;
  status: 'in_progress' | 'completed';
  score: number;
  maxScore: number;
  emojiRows?: string[];
  completedAt?: number;
}

export type DailyProgressMap = Record<string, Record<string, DailyGameResult>>; // date -> gameId -> result

export const AVATAR_COLORS = [
  '#003082',
  '#0D9488',
  '#D97706',
  '#BE123C',
  '#4F46E5',
  '#047857',
];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadProfile(): PlayerProfile {
  const existing = safeParse<PlayerProfile | null>(localStorage.getItem(KEYS.PROFILE), null);
  if (existing && existing.userId) return existing;
  const generated: PlayerProfile = {
    userId: `u_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
    displayName: 'Commuter',
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
  };
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(generated));
  return generated;
}

export function saveProfile(profile: PlayerProfile): void {
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export function loadPrefs(): UserPrefs {
  return safeParse<UserPrefs>(localStorage.getItem(KEYS.PREFS), {
    lang: 'en',
    colorblind: false,
    soundEnabled: true,
    reminderEnabled: false,
  });
}

export function savePrefs(prefs: UserPrefs): void {
  localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
}

export function loadDailyProgress(): DailyProgressMap {
  return safeParse<DailyProgressMap>(localStorage.getItem(KEYS.DAILY_PROGRESS), {});
}

export function saveDailyResult(result: DailyGameResult): DailyProgressMap {
  const map = loadDailyProgress();
  if (!map[result.date]) map[result.date] = {};
  map[result.date][result.gameId] = result;
  localStorage.setItem(KEYS.DAILY_PROGRESS, JSON.stringify(map));
  return map;
}

export function computeDailyStreak(progress: DailyProgressMap, todayStr = getTodayDateString()): number {
  let streak = 0;
  let cursor = todayStr;

  const hasCompletedOn = (d: string) => {
    const day = progress[d];
    if (!day) return false;
    return Object.values(day).some((r) => r.status === 'completed');
  };

  if (hasCompletedOn(cursor)) {
    streak = 1;
    cursor = addDaysToDateString(cursor, -1);
  } else {
    // Check yesterday so streak isn't broken mid-day before first daily
    cursor = addDaysToDateString(cursor, -1);
  }

  while (hasCompletedOn(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }

  return streak;
}

export function getCachedDailyBundle(dateStr: string): DailyBundlePayload {
  const cached = safeParse<Record<string, DailyBundlePayload>>(
    localStorage.getItem(KEYS.OFFLINE_BUNDLES),
    {}
  );
  if (cached[dateStr]) return cached[dateStr];
  const fresh = buildDailyBundle(dateStr);
  cached[dateStr] = fresh;
  localStorage.setItem(KEYS.OFFLINE_BUNDLES, JSON.stringify(cached));
  return fresh;
}

export async function prefetchNext7DaysOffline(todayStr = getTodayDateString()): Promise<number> {
  const cached = safeParse<Record<string, DailyBundlePayload>>(
    localStorage.getItem(KEYS.OFFLINE_BUNDLES),
    {}
  );
  try {
    const res = await fetch(`/api/v1/dailies/${todayStr}?days=8`);
    if (res.ok) {
      const data = (await res.json()) as { bundles: Record<string, DailyBundlePayload> };
      const merged = { ...cached, ...data.bundles };
      localStorage.setItem(KEYS.OFFLINE_BUNDLES, JSON.stringify(merged));
      return Object.keys(data.bundles).length;
    }
  } catch {
    // Offline fallback: deterministically precompute next 7 days locally
    for (let i = 0; i < 8; i++) {
      const d = addDaysToDateString(todayStr, i);
      if (!cached[d]) cached[d] = buildDailyBundle(d);
    }
    localStorage.setItem(KEYS.OFFLINE_BUNDLES, JSON.stringify(cached));
  }
  return 8;
}

export function loadSavedLeagueCodes(): string[] {
  return safeParse<string[]>(localStorage.getItem(KEYS.LEAGUES), []);
}

export function addSavedLeagueCode(code: string): string[] {
  const clean = code.toUpperCase().trim();
  const list = loadSavedLeagueCodes();
  if (!list.includes(clean)) {
    const next = [clean, ...list].slice(0, 12);
    localStorage.setItem(KEYS.LEAGUES, JSON.stringify(next));
    return next;
  }
  return list;
}

export function loadRecentMatchCodes(): string[] {
  return safeParse<string[]>(localStorage.getItem(KEYS.RECENT_MATCHES), []);
}

export function addRecentMatchCode(code: string): string[] {
  const clean = code.toUpperCase().trim();
  const list = loadRecentMatchCodes().filter((c) => c !== clean);
  const next = [clean, ...list].slice(0, 10);
  localStorage.setItem(KEYS.RECENT_MATCHES, JSON.stringify(next));
  return next;
}
