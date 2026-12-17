import { GAMES_CATALOG, GameCategory, GameId, Lang } from '../data/i18n';
import type { DailyBundlePayload } from '../engine/gameLogic';
import { addDaysToDateString, getTodayDateString } from '../engine/geoMath';
import { normalizeStoredGameScore } from '../engine/hubHelpers';
import {
  AtlasPassportMap,
  loadAtlasPassport,
  mergeAtlasPassport,
} from './passportStorage';
import {
  MilestoneMeta,
  loadMilestoneMeta,
  mergeMilestoneMeta,
} from '../engine/progressionLogic';
import {
  ChallengeHistoryRecord,
  loadChallengeHistory,
  mergeChallengeHistory,
} from './challengeHistory';

const KEYS = {
  PROFILE: 'atlas_spoor_profile_v1',
  PREFS: 'atlas_spoor_prefs_v1',
  DAILY_PROGRESS: 'atlas_spoor_daily_v1',
  OFFLINE_BUNDLES: 'atlas_spoor_bundles_v1',
  LEAGUES: 'atlas_spoor_leagues_v1',
  RECENT_MATCHES: 'atlas_spoor_matches_v1',
  STREAK_FREEZES: 'atlas_spoor_freezes_v1',
  STATIC_LEAGUES: 'dailyglobe_static_leagues_v1',
  BACKUP_META: 'atlas_spoor_backup_meta_v1',
  TYPING_BESTS: 'dailyglobe_typing_bests_v1',
};

const VALID_GAME_IDS = new Set<string>(GAMES_CATALOG.map((g) => g.id));
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface BackupMeta {
  lastExportedAt?: number;
  lastImportedAt?: number;
  noticeDismissed?: boolean;
}

export interface PlayerProfile {
  userId: string;
  displayName: string;
  avatarColor: string;
}

export type ThemeMode = 'light' | 'dark';

export interface UserPrefs {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  reminderEnabled: boolean;
  theme: ThemeMode;
  hardMode?: boolean;
}

export interface DailyGameResult {
  gameId: GameId;
  date: string;
  status: 'in_progress' | 'completed';
  score: number;
  maxScore: number;
  emojiRows?: string[];
  completedAt?: number;
  hardMode?: boolean;
}

export type DailyProgressMap = Record<string, Record<string, DailyGameResult>>; // date -> gameId -> result

export interface StreakFreezeState {
  usedDates: string[]; // ISO dates bridged by a weekly Streak Freeze
}

export interface StreakInfo {
  current: number;
  longest: number;
  freezeAvailable: boolean;
  freezeUsedRecently: boolean;
  daysUntilNextFreeze: number;
  protectedToday: boolean;
}

export interface GlobalStatsSummary {
  totalCompleted: number;
  activeDays: number;
  averagePct: number;
  bestCategory: { category: GameCategory; avgPct: number; count: number } | null;
  categoryBreakdown: Array<{ category: GameCategory; avgPct: number; count: number }>;
  perGame: Array<{
    gameId: GameId;
    played: number;
    bestScore: number;
    maxScore: number;
    avgPct: number;
  }>;
  heatmapDays: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }>;
  streak: StreakInfo;
}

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
    displayName: 'Explorer',
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
  };
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(generated));
  return generated;
}

export function saveProfile(profile: PlayerProfile): void {
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export function detectBrowserLang(
  nav: { languages?: readonly string[]; language?: string } | null | undefined =
    typeof navigator !== 'undefined' ? navigator : null
): Lang {
  if (!nav) return 'nl';
  const candidates: string[] = [];
  if (Array.isArray(nav.languages) && nav.languages.length > 0) {
    candidates.push(...nav.languages);
  }
  if (typeof nav.language === 'string' && nav.language) {
    candidates.push(nav.language);
  }
  if (candidates.length === 0) return 'nl';
  for (const raw of candidates) {
    const code = raw.toLowerCase().trim();
    if (code.startsWith('nl') || code.startsWith('fy')) return 'nl';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export function loadPrefs(): UserPrefs {
  const parsed = safeParse<Partial<UserPrefs>>(localStorage.getItem(KEYS.PREFS), {});
  const systemPrefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolvedTheme: ThemeMode =
    parsed.theme === 'dark' || parsed.theme === 'light'
      ? parsed.theme
      : systemPrefersDark
        ? 'dark'
        : 'light';
  const resolvedLang: Lang =
    parsed.lang === 'nl' || parsed.lang === 'en' ? parsed.lang : detectBrowserLang();
  return {
    lang: resolvedLang,
    colorblind: Boolean(parsed.colorblind),
    soundEnabled: parsed.soundEnabled ?? true,
    reminderEnabled: Boolean(parsed.reminderEnabled),
    theme: resolvedTheme,
    hardMode: Boolean(parsed.hardMode),
  };
}

export function savePrefs(prefs: UserPrefs): void {
  localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
}

export function loadBackupMeta(): BackupMeta {
  if (typeof localStorage === 'undefined') return {};
  const parsed = safeParse<Partial<BackupMeta>>(localStorage.getItem(KEYS.BACKUP_META), {});
  return {
    lastExportedAt:
      typeof parsed.lastExportedAt === 'number' && Number.isFinite(parsed.lastExportedAt)
        ? parsed.lastExportedAt
        : undefined,
    lastImportedAt:
      typeof parsed.lastImportedAt === 'number' && Number.isFinite(parsed.lastImportedAt)
        ? parsed.lastImportedAt
        : undefined,
    noticeDismissed: Boolean(parsed.noticeDismissed),
  };
}

export function saveBackupMeta(patch: Partial<BackupMeta>): BackupMeta {
  const next: BackupMeta = { ...loadBackupMeta(), ...patch };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(KEYS.BACKUP_META, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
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

export function loadStreakFreezes(): StreakFreezeState {
  if (typeof localStorage === 'undefined') return { usedDates: [] };
  const parsed = safeParse<Partial<StreakFreezeState>>(
    localStorage.getItem(KEYS.STREAK_FREEZES),
    {}
  );
  return {
    usedDates: Array.isArray(parsed.usedDates) ? parsed.usedDates : [],
  };
}

function hasCompletedOnDate(progress: DailyProgressMap, dateStr: string): boolean {
  const day = progress[dateStr];
  if (!day) return false;
  return Object.values(day).some((r) => r.status === 'completed');
}

/**
 * Computes current streak, longest streak, and 1x-per-week Streak Freeze protection
 * (earned automatically after 5+ consecutive days played; bridges up to 1 missed day per 7-day window).
 */
export function computeStreakInfo(
  progress: DailyProgressMap,
  todayStr = getTodayDateString()
): StreakInfo {
  const activeDates = Object.keys(progress)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && hasCompletedOnDate(progress, d))
    .sort();

  const activeSet = new Set(activeDates);

  // Compute longest historical streak (allowing 1 freeze bridge after every 5 consecutive active days)
  let longest = 0;
  if (activeDates.length > 0) {
    let run = 0;
    let consecutiveSinceFreeze = 0;
    let prevDate: string | null = null;
    for (const d of activeDates) {
      if (!prevDate) {
        run = 1;
        consecutiveSinceFreeze = 1;
      } else {
        const diffDays = Math.round(
          (new Date(`${d}T00:00:00Z`).getTime() - new Date(`${prevDate}T00:00:00Z`).getTime()) /
            86_400_000
        );
        if (diffDays === 1) {
          run += 1;
          consecutiveSinceFreeze += 1;
        } else if (diffDays === 2 && consecutiveSinceFreeze >= 5) {
          // 1 missed day bridged by an earned Streak Freeze!
          run += 1;
          consecutiveSinceFreeze = 1;
        } else {
          run = 1;
          consecutiveSinceFreeze = 1;
        }
      }
      if (run > longest) longest = run;
      prevDate = d;
    }
  }

  // Compute current streak walking backwards from today (with at most 1 weekly Streak Freeze bridge)
  let current = 0;
  let freezeUsedRecently = false;
  let protectedToday = false;
  let cursor = todayStr;

  if (activeSet.has(cursor)) {
    current = 1;
    cursor = addDaysToDateString(cursor, -1);
  } else {
    // Mid-day grace: check yesterday first
    cursor = addDaysToDateString(cursor, -1);
    if (!activeSet.has(cursor)) {
      // Check if player missed ONLY yesterday AND had >=5 consecutive days right before yesterday
      const twoDaysAgo = addDaysToDateString(todayStr, -2);
      let priorRun = 0;
      let check = twoDaysAgo;
      while (activeSet.has(check)) {
        priorRun += 1;
        check = addDaysToDateString(check, -1);
      }
      if (priorRun >= 5) {
        current = priorRun;
        freezeUsedRecently = true;
        protectedToday = true;
        return {
          current,
          longest: Math.max(longest, current),
          freezeAvailable: false,
          freezeUsedRecently,
          daysUntilNextFreeze: 5,
          protectedToday,
        };
      }
      return {
        current: 0,
        longest,
        freezeAvailable: false,
        freezeUsedRecently: false,
        daysUntilNextFreeze: 5,
        protectedToday: false,
      };
    }
  }

  let gapsBridged = 0;
  while (true) {
    if (activeSet.has(cursor)) {
      current += 1;
      cursor = addDaysToDateString(cursor, -1);
    } else if (gapsBridged === 0) {
      // Check whether the player had earned a freeze (>=5 consecutive days before this single gap)
      const beforeGap = addDaysToDateString(cursor, -1);
      let prior = 0;
      let probe = beforeGap;
      while (activeSet.has(probe)) {
        prior += 1;
        probe = addDaysToDateString(probe, -1);
      }
      if (prior >= 5) {
        gapsBridged = 1;
        freezeUsedRecently = true;
        cursor = beforeGap;
      } else {
        break;
      }
    } else {
      break;
    }
  }

  const freezeAvailable = current >= 5 && !freezeUsedRecently;
  const daysUntilNextFreeze = freezeAvailable ? 0 : Math.max(1, 5 - (current % 5));

  return {
    current,
    longest: Math.max(longest, current),
    freezeAvailable,
    freezeUsedRecently,
    daysUntilNextFreeze,
    protectedToday,
  };
}

export function computeDailyStreak(
  progress: DailyProgressMap,
  todayStr = getTodayDateString()
): number {
  return computeStreakInfo(progress, todayStr).current;
}

export function computeGlobalStats(
  progress: DailyProgressMap,
  todayStr = getTodayDateString()
): GlobalStatsSummary {
  const streak = computeStreakInfo(progress, todayStr);
  const perGameMap = new Map<
    GameId,
    { played: number; bestScore: number; maxScore: number; pctSum: number }
  >();
  const catMap = new Map<GameCategory, { count: number; pctSum: number }>();

  let totalCompleted = 0;
  let totalPctSum = 0;
  let activeDays = 0;

  for (const [, dayEntries] of Object.entries(progress)) {
    const completed = Object.values(dayEntries).filter((r) => r.status === 'completed');
    if (completed.length > 0) activeDays += 1;
    for (const r of completed) {
      const meta = GAMES_CATALOG.find((g) => g.id === r.gameId);
      if (!meta) continue;
      const normalized = normalizeStoredGameScore(meta.id, r.score, r.maxScore || meta.maxScore);
      const denom = Math.max(1, normalized.maxScore);
      const pct = Math.min(100, Math.round((normalized.score / denom) * 100));
      totalCompleted += 1;
      totalPctSum += pct;

      const prev = perGameMap.get(meta.id) ?? {
        played: 0,
        bestScore: 0,
        maxScore: meta.maxScore,
        pctSum: 0,
      };
      prev.played += 1;
      prev.bestScore = Math.max(prev.bestScore, normalized.score);
      prev.maxScore = Math.max(prev.maxScore, normalized.maxScore);
      prev.pctSum += pct;
      perGameMap.set(meta.id, prev);

      const cPrev = catMap.get(meta.category) ?? { count: 0, pctSum: 0 };
      cPrev.count += 1;
      cPrev.pctSum += pct;
      catMap.set(meta.category, cPrev);
    }
  }

  const categoryBreakdown = (['netherlands', 'maps', 'countries', 'science'] as GameCategory[]).map(
    (category) => {
      const c = catMap.get(category);
      return {
        category,
        count: c?.count ?? 0,
        avgPct: c && c.count > 0 ? Math.round(c.pctSum / c.count) : 0,
      };
    }
  );

  const playedCats = categoryBreakdown.filter((c) => c.count > 0);
  const bestCategory =
    playedCats.length > 0
      ? [...playedCats].sort((a, b) => b.avgPct - a.avgPct || b.count - a.count)[0]
      : null;

  const perGame = GAMES_CATALOG.map((meta) => {
    const p = perGameMap.get(meta.id);
    return {
      gameId: meta.id,
      played: p?.played ?? 0,
      bestScore: p?.bestScore ?? 0,
      maxScore: p?.maxScore ?? meta.maxScore,
      avgPct: p && p.played > 0 ? Math.round(p.pctSum / p.played) : 0,
    };
  });

  // Last 35 days (5 weeks) activity heatmap
  const heatmapDays: GlobalStatsSummary['heatmapDays'] = [];
  for (let offset = -34; offset <= 0; offset++) {
    const date = addDaysToDateString(todayStr, offset);
    const day = progress[date];
    const count = day
      ? Object.values(day).filter((r) => r.status === 'completed').length
      : 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count === 1 ? 1 : count <= 4 ? 2 : count <= 9 ? 3 : 4;
    heatmapDays.push({ date, count, level });
  }

  return {
    totalCompleted,
    activeDays,
    averagePct: totalCompleted > 0 ? Math.round(totalPctSum / totalCompleted) : 0,
    bestCategory,
    categoryBreakdown,
    perGame,
    heatmapDays,
    streak,
  };
}

/**
 * 100% Static Progress Transfer Export/Import (transfers full progress between devices via DG1. code or JSON without a backend!)
 */
export interface RecoveryPayload {
  format?: 'dailyglobe-progress-v1';
  v: 1;
  exportedAt: number;
  profile: PlayerProfile;
  prefs: UserPrefs;
  dailyProgress: DailyProgressMap;
  spoordleHistory?: unknown;
  spoordleSurvivalBest?: number;
  atlasPassport?: AtlasPassportMap;
  milestoneMeta?: MilestoneMeta;
  challengeHistory?: ChallengeHistoryRecord[];
  typingBests?: Record<string, unknown>;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function buildRecoveryPayload(): RecoveryPayload {
  return {
    format: 'dailyglobe-progress-v1',
    v: 1,
    exportedAt: Date.now(),
    profile: loadProfile(),
    prefs: loadPrefs(),
    dailyProgress: loadDailyProgress(),
    spoordleHistory: safeParse(localStorage.getItem('spoordle_history_v1'), {}),
    spoordleSurvivalBest: Number(localStorage.getItem('spoordle_survival_best_v1') || '0') || 0,
    atlasPassport: loadAtlasPassport(),
    milestoneMeta: loadMilestoneMeta(),
    challengeHistory: loadChallengeHistory(),
    typingBests: safeParse<Record<string, unknown>>(localStorage.getItem(KEYS.TYPING_BESTS), {}),
  };
}

export function exportRecoveryCode(): string {
  const payload = buildRecoveryPayload();
  saveBackupMeta({ lastExportedAt: payload.exportedAt });
  return `DG1.${toBase64Url(JSON.stringify(payload))}`;
}

export function exportProgressJson(): string {
  const payload = buildRecoveryPayload();
  saveBackupMeta({ lastExportedAt: payload.exportedAt });
  return JSON.stringify(payload, null, 2);
}

export function importRecoveryCode(rawCode: string): {
  ok: boolean;
  daysImported: number;
  gamesImported: number;
  countriesImported: number;
  profile?: PlayerProfile;
  prefs?: UserPrefs;
  dailyProgress?: DailyProgressMap;
  error?: string;
} {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, daysImported: 0, gamesImported: 0, countriesImported: 0, error: 'Empty code' };
  }
  if (trimmed.length > 2_000_000) {
    return {
      ok: false,
      daysImported: 0,
      gamesImported: 0,
      countriesImported: 0,
      error: 'Backup payload too large',
    };
  }
  try {
    const compactIfCode = trimmed.startsWith('DG1.') ? trimmed.replace(/\s+/g, '') : trimmed;
    const jsonStr = compactIfCode.startsWith('DG1.')
      ? fromBase64Url(compactIfCode.slice(4))
      : compactIfCode;
    const parsed = JSON.parse(jsonStr) as Partial<RecoveryPayload>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      parsed.v !== 1 ||
      !parsed.dailyProgress ||
      typeof parsed.dailyProgress !== 'object' ||
      Array.isArray(parsed.dailyProgress)
    ) {
      return {
        ok: false,
        daysImported: 0,
        gamesImported: 0,
        countriesImported: 0,
        error: 'Invalid recovery code format',
      };
    }

    // Merge daily progress keeping the highest score per validated date+game
    const currentProgress = loadDailyProgress();
    const merged: DailyProgressMap = { ...currentProgress };
    let validDaysCount = 0;
    let validGamesCount = 0;

    for (const [date, dayMap] of Object.entries(parsed.dailyProgress)) {
      if (
        FORBIDDEN_KEYS.has(date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !dayMap ||
        typeof dayMap !== 'object' ||
        Array.isArray(dayMap)
      ) {
        continue;
      }
      let dayHadValid = false;
      const targetDay: Record<string, DailyGameResult> = { ...(merged[date] ?? {}) };
      for (const [gid, res] of Object.entries(dayMap)) {
        if (
          FORBIDDEN_KEYS.has(gid) ||
          !VALID_GAME_IDS.has(gid) ||
          !res ||
          typeof res !== 'object' ||
          Array.isArray(res)
        ) {
          continue;
        }
        const safeScore =
          typeof res.score === 'number' && Number.isFinite(res.score)
            ? Math.max(0, Math.round(res.score))
            : 0;
        const safeMaxScore =
          typeof res.maxScore === 'number' && Number.isFinite(res.maxScore) && res.maxScore > 0
            ? Math.round(res.maxScore)
            : 1000;
        const sanitizedRes: DailyGameResult = {
          gameId: gid as GameId,
          date,
          status: res.status === 'completed' ? 'completed' : 'in_progress',
          score: safeScore,
          maxScore: safeMaxScore,
          emojiRows: Array.isArray(res.emojiRows)
            ? res.emojiRows.filter((row): row is string => typeof row === 'string').slice(0, 24)
            : undefined,
          completedAt:
            typeof res.completedAt === 'number' && Number.isFinite(res.completedAt)
              ? res.completedAt
              : undefined,
          hardMode: Boolean(res.hardMode),
        };

        const existing = targetDay[gid];
        const nextNorm = normalizeStoredGameScore(gid as GameId, sanitizedRes.score, sanitizedRes.maxScore);
        const existingNorm = existing
          ? normalizeStoredGameScore(gid as GameId, existing.score ?? 0, existing.maxScore ?? 1000)
          : null;
        if (!existingNorm || nextNorm.score >= existingNorm.score) {
          targetDay[gid] = sanitizedRes;
        }
        dayHadValid = true;
        validGamesCount += 1;
      }
      if (dayHadValid) {
        merged[date] = targetDay;
        validDaysCount += 1;
      }
    }
    localStorage.setItem(KEYS.DAILY_PROGRESS, JSON.stringify(merged));

    let nextProfile = loadProfile();
    if (
      parsed.profile &&
      typeof parsed.profile === 'object' &&
      typeof parsed.profile.displayName === 'string' &&
      parsed.profile.displayName.trim()
    ) {
      nextProfile = {
        ...nextProfile,
        displayName: parsed.profile.displayName.trim().slice(0, 32),
        avatarColor:
          typeof parsed.profile.avatarColor === 'string' &&
          /^#[0-9a-fA-F]{6}$/.test(parsed.profile.avatarColor)
            ? parsed.profile.avatarColor
            : nextProfile.avatarColor,
      };
      saveProfile(nextProfile);
    }

    let nextPrefs = loadPrefs();
    if (parsed.prefs && typeof parsed.prefs === 'object') {
      nextPrefs = {
        ...nextPrefs,
        lang:
          parsed.prefs.lang === 'nl' || parsed.prefs.lang === 'en'
            ? parsed.prefs.lang
            : nextPrefs.lang,
        colorblind:
          typeof parsed.prefs.colorblind === 'boolean'
            ? parsed.prefs.colorblind
            : nextPrefs.colorblind,
        soundEnabled:
          typeof parsed.prefs.soundEnabled === 'boolean'
            ? parsed.prefs.soundEnabled
            : nextPrefs.soundEnabled,
        reminderEnabled:
          typeof parsed.prefs.reminderEnabled === 'boolean'
            ? parsed.prefs.reminderEnabled
            : nextPrefs.reminderEnabled,
        theme:
          parsed.prefs.theme === 'dark' || parsed.prefs.theme === 'light'
            ? parsed.prefs.theme
            : nextPrefs.theme,
        hardMode:
          typeof parsed.prefs.hardMode === 'boolean' ? parsed.prefs.hardMode : nextPrefs.hardMode,
      };
      savePrefs(nextPrefs);
    }

    if (
      parsed.spoordleHistory &&
      typeof parsed.spoordleHistory === 'object' &&
      !Array.isArray(parsed.spoordleHistory)
    ) {
      const existingSp = safeParse<Record<string, unknown>>(
        localStorage.getItem('spoordle_history_v1'),
        {}
      );
      const nextSp: Record<string, unknown> = { ...existingSp };
      for (const [k, v] of Object.entries(parsed.spoordleHistory as Record<string, unknown>)) {
        if (!FORBIDDEN_KEYS.has(k)) {
          nextSp[k] = v;
        }
      }
      localStorage.setItem('spoordle_history_v1', JSON.stringify(nextSp));
    }

    if (
      typeof parsed.spoordleSurvivalBest === 'number' &&
      Number.isFinite(parsed.spoordleSurvivalBest)
    ) {
      const curBest = Number(localStorage.getItem('spoordle_survival_best_v1') || '0') || 0;
      if (parsed.spoordleSurvivalBest > curBest) {
        localStorage.setItem(
          'spoordle_survival_best_v1',
          String(Math.round(parsed.spoordleSurvivalBest))
        );
      }
    }

    let countriesImported = 0;
    if (
      parsed.atlasPassport &&
      typeof parsed.atlasPassport === 'object' &&
      !Array.isArray(parsed.atlasPassport)
    ) {
      countriesImported = Object.keys(parsed.atlasPassport).length;
      mergeAtlasPassport(parsed.atlasPassport);
    }

    if (
      parsed.milestoneMeta &&
      typeof parsed.milestoneMeta === 'object' &&
      !Array.isArray(parsed.milestoneMeta)
    ) {
      mergeMilestoneMeta(parsed.milestoneMeta);
    }

    if (Array.isArray(parsed.challengeHistory)) {
      mergeChallengeHistory(parsed.challengeHistory);
    }

    if (
      parsed.typingBests &&
      typeof parsed.typingBests === 'object' &&
      !Array.isArray(parsed.typingBests)
    ) {
      const existingTyping = safeParse<
        Record<string, { bestFound?: number; total?: number; bestElapsedMs?: number }>
      >(localStorage.getItem(KEYS.TYPING_BESTS), {});
      const mergedTyping: Record<string, unknown> = { ...existingTyping };
      for (const [key, val] of Object.entries(parsed.typingBests)) {
        if (FORBIDDEN_KEYS.has(key) || !val || typeof val !== 'object' || Array.isArray(val)) {
          continue;
        }
        const inc = val as { bestFound?: number; total?: number; bestElapsedMs?: number };
        const cur = existingTyping[key];
        const incFound = typeof inc.bestFound === 'number' ? inc.bestFound : 0;
        const curFound = typeof cur?.bestFound === 'number' ? cur.bestFound : -1;
        const incMs = typeof inc.bestElapsedMs === 'number' ? inc.bestElapsedMs : Number.MAX_SAFE_INTEGER;
        const curMs = typeof cur?.bestElapsedMs === 'number' ? cur.bestElapsedMs : Number.MAX_SAFE_INTEGER;
        if (!cur || incFound > curFound || (incFound === curFound && incMs < curMs)) {
          mergedTyping[key] = val;
        }
      }
      localStorage.setItem(KEYS.TYPING_BESTS, JSON.stringify(mergedTyping));
    }

    saveBackupMeta({ lastImportedAt: Date.now() });

    return {
      ok: true,
      daysImported: validDaysCount,
      gamesImported: validGamesCount,
      countriesImported,
      profile: nextProfile,
      prefs: nextPrefs,
      dailyProgress: merged,
    };
  } catch {
    return {
      ok: false,
      daysImported: 0,
      gamesImported: 0,
      countriesImported: 0,
      error: 'Could not decode recovery code',
    };
  }
}

export function buildDailyReminderIcs(lang: Lang): string {
  const summary =
    lang === 'nl'
      ? 'dailyglobe.nl — Dagelijkse aardrijkskunde & Spoor-dle'
      : 'dailyglobe.nl — Daily Geography & Spoor-dle';
  const desc =
    lang === 'nl'
      ? 'Speel vandaag Spoor-dle of Mini Daily 5 op https://dailyglobe.nl/ om je reeks te behouden!'
      : 'Play today’s Spoor-dle or Mini Daily 5 on https://dailyglobe.nl/ to keep your streak alive!';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//dailyglobe.nl//Daily Reminder//NL',
    'BEGIN:VEVENT',
    'UID:dailyglobe-reminder@dailyglobe.nl',
    'DTSTART:20261209T090000',
    'DTEND:20261209T091000',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'URL:https://dailyglobe.nl/',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * 100% Static client-side prefetch: dynamically imports the game engine on idle and
 * deterministically computes Today + next 7 days locally with zero backend/server calls.
 */
export async function prefetchNext7DaysOffline(todayStr = getTodayDateString()): Promise<number> {
  const cached = safeParse<Record<string, DailyBundlePayload>>(
    localStorage.getItem(KEYS.OFFLINE_BUNDLES),
    {}
  );
  const missingDates: string[] = [];
  for (let i = 0; i < 8; i++) {
    const d = addDaysToDateString(todayStr, i);
    if (!cached[d]) missingDates.push(d);
  }
  if (missingDates.length > 0) {
    const { buildDailyBundle } = await import('../engine/gameLogic');
    for (const d of missingDates) {
      cached[d] = buildDailyBundle(d);
    }
    try {
      localStorage.setItem(KEYS.OFFLINE_BUNDLES, JSON.stringify(cached));
    } catch {
      // Ignore quota errors
    }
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
