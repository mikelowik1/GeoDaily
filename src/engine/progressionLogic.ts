import { GAMES_CATALOG, GameId } from '../data/i18n';
import { getTodayDateString } from './geoMath';
import { AtlasPassportMap, TOTAL_SOVEREIGN_COUNTRIES } from '../utils/passportStorage';
import type { DailyProgressMap, GlobalStatsSummary } from '../utils/storage';

export const MILESTONES_STORAGE_KEY = 'dailyglobe_milestones_v1';

export type BadgeCategory = 'streaks' | 'mastery' | 'netherlands' | 'atlas';

export interface ExplorerRank {
  level: number;
  id: string;
  minXp: number;
  titleEn: string;
  titleNl: string;
  accent: string;
}

export interface AchievementBadge {
  id: string;
  category: BadgeCategory;
  titleEn: string;
  titleNl: string;
  descEn: string;
  descNl: string;
  current: number;
  target: number;
  unlocked: boolean;
}

export interface MilestoneMeta {
  hardModeClears: number;
  hardModeGameIds: string[];
  seenBadgeIds: string[];
  highestSeenRank: number;
  playlistsCompleted: number;
}

export interface ProgressionSummary {
  xp: number;
  rank: ExplorerRank;
  nextRank: ExplorerRank | null;
  progressPct: number;
  badges: AchievementBadge[];
  unlockedCount: number;
  totalBadges: number;
}

export const EXPLORER_RANKS: readonly ExplorerRank[] = [
  {
    level: 1,
    id: 'apprentice',
    minXp: 0,
    titleEn: 'Apprentice Cartographer',
    titleNl: 'Leerling-cartograaf',
    accent: '#64748B',
  },
  {
    level: 2,
    id: 'scout',
    minXp: 250,
    titleEn: 'Compass Scout',
    titleNl: 'Kompasverkenner',
    accent: '#0D9488',
  },
  {
    level: 3,
    id: 'surveyor',
    minXp: 750,
    titleEn: 'Field Surveyor',
    titleNl: 'Landmeter',
    accent: '#0284C7',
  },
  {
    level: 4,
    id: 'navigator',
    minXp: 1600,
    titleEn: 'Meridian Navigator',
    titleNl: 'Meridiaannavigator',
    accent: '#003082',
  },
  {
    level: 5,
    id: 'geographer',
    minXp: 3000,
    titleEn: 'Senior Geographer',
    titleNl: 'Aardrijkskundige',
    accent: '#4F46E5',
  },
  {
    level: 6,
    id: 'expedition',
    minXp: 5200,
    titleEn: 'Expedition Leader',
    titleNl: 'Expeditieleider',
    accent: '#D97706',
  },
  {
    level: 7,
    id: 'fellow',
    minXp: 8500,
    titleEn: 'Royal Atlas Fellow',
    titleNl: 'Koninklijk Atlaslid',
    accent: '#BE123C',
  },
  {
    level: 8,
    id: 'grandmaster',
    minXp: 13500,
    titleEn: 'Grand Atlas Master',
    titleNl: 'Grootmeester van de Atlas',
    accent: '#B45309',
  },
];

const DEFAULT_META: MilestoneMeta = {
  hardModeClears: 0,
  hardModeGameIds: [],
  seenBadgeIds: [],
  highestSeenRank: 1,
  playlistsCompleted: 0,
};

export function loadMilestoneMeta(): MilestoneMeta {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_META };
  try {
    const raw = localStorage.getItem(MILESTONES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw) as Partial<MilestoneMeta>;
    return {
      hardModeClears:
        typeof parsed.hardModeClears === 'number' && Number.isFinite(parsed.hardModeClears)
          ? Math.max(0, Math.round(parsed.hardModeClears))
          : 0,
      hardModeGameIds: Array.isArray(parsed.hardModeGameIds)
        ? parsed.hardModeGameIds.filter((x): x is string => typeof x === 'string')
        : [],
      seenBadgeIds: Array.isArray(parsed.seenBadgeIds)
        ? parsed.seenBadgeIds.filter((x): x is string => typeof x === 'string')
        : [],
      highestSeenRank:
        typeof parsed.highestSeenRank === 'number' && Number.isFinite(parsed.highestSeenRank)
          ? Math.max(1, Math.round(parsed.highestSeenRank))
          : 1,
      playlistsCompleted:
        typeof parsed.playlistsCompleted === 'number' && Number.isFinite(parsed.playlistsCompleted)
          ? Math.max(0, Math.round(parsed.playlistsCompleted))
          : 0,
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function saveMilestoneMeta(meta: MilestoneMeta): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(MILESTONES_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordHardModeClear(gameId: GameId): MilestoneMeta {
  const meta = loadMilestoneMeta();
  const next: MilestoneMeta = {
    ...meta,
    hardModeClears: meta.hardModeClears + 1,
    hardModeGameIds: meta.hardModeGameIds.includes(gameId)
      ? meta.hardModeGameIds
      : [...meta.hardModeGameIds, gameId],
  };
  saveMilestoneMeta(next);
  return next;
}

export function recordPlaylistCompleted(): MilestoneMeta {
  const meta = loadMilestoneMeta();
  const next: MilestoneMeta = {
    ...meta,
    playlistsCompleted: meta.playlistsCompleted + 1,
  };
  saveMilestoneMeta(next);
  return next;
}

export function mergeMilestoneMeta(incoming: unknown): MilestoneMeta {
  const cur = loadMilestoneMeta();
  if (!incoming || typeof incoming !== 'object') return cur;
  const inc = incoming as Partial<MilestoneMeta>;
  const merged: MilestoneMeta = {
    hardModeClears: Math.max(
      cur.hardModeClears,
      typeof inc.hardModeClears === 'number' ? Math.max(0, Math.round(inc.hardModeClears)) : 0
    ),
    hardModeGameIds: Array.from(
      new Set([
        ...cur.hardModeGameIds,
        ...(Array.isArray(inc.hardModeGameIds)
          ? inc.hardModeGameIds.filter((x): x is string => typeof x === 'string')
          : []),
      ])
    ),
    seenBadgeIds: Array.from(
      new Set([
        ...cur.seenBadgeIds,
        ...(Array.isArray(inc.seenBadgeIds)
          ? inc.seenBadgeIds.filter((x): x is string => typeof x === 'string')
          : []),
      ])
    ),
    highestSeenRank: Math.max(
      cur.highestSeenRank,
      typeof inc.highestSeenRank === 'number' ? Math.max(1, Math.round(inc.highestSeenRank)) : 1
    ),
    playlistsCompleted: Math.max(
      cur.playlistsCompleted,
      typeof inc.playlistsCompleted === 'number'
        ? Math.max(0, Math.round(inc.playlistsCompleted))
        : 0
    ),
  };
  saveMilestoneMeta(merged);
  return merged;
}

export function evaluateProgression(params: {
  dailyProgress: DailyProgressMap;
  stats: GlobalStatsSummary;
  passport: AtlasPassportMap;
  meta: MilestoneMeta;
  todayStr?: string;
}): ProgressionSummary {
  const { dailyProgress, stats, passport, meta, todayStr = getTodayDateString() } = params;

  let highScoreCount = 0;
  let perfectScoreCount = 0;
  let nlCompletedCount = 0;
  let spoordleBest = 0;
  let spoordleCount = 0;
  let landmarksCount = 0;
  const distinctGames = new Set<string>();
  let maxGamesInOneDay = 0;
  let hardClearsFromDaily = 0;

  for (const [, dayEntries] of Object.entries(dailyProgress)) {
    const completed = Object.values(dayEntries).filter((r) => r.status === 'completed');
    if (completed.length > maxGamesInOneDay) maxGamesInOneDay = completed.length;

    for (const r of completed) {
      distinctGames.add(r.gameId);
      const catalogEntry = GAMES_CATALOG.find((g) => g.id === r.gameId);
      const maxS = Math.max(1, r.maxScore || catalogEntry?.maxScore || 1000);
      const ratio = r.score / maxS;
      if (ratio >= 0.8) highScoreCount += 1;
      if (ratio >= 0.95) perfectScoreCount += 1;
      if (r.hardMode) hardClearsFromDaily += 1;

      if (
        r.gameId === 'spoordle' ||
        r.gameId === 'stationpinpointer' ||
        r.gameId === 'nlwater' ||
        r.gameId === 'nlprovinces'
      ) {
        nlCompletedCount += 1;
      }
      if (r.gameId === 'spoordle') {
        spoordleCount += 1;
        if (r.score > spoordleBest) spoordleBest = r.score;
      }
      if (r.gameId === 'landmarks') {
        landmarksCount += 1;
      }
    }
  }

  const todayCount = Object.values(dailyProgress[todayStr] ?? {}).filter(
    (r) => r.status === 'completed'
  ).length;
  maxGamesInOneDay = Math.max(maxGamesInOneDay, todayCount);

  const discoveredCountries = Math.min(TOTAL_SOVEREIGN_COUNTRIES, Object.keys(passport).length);
  const masteredCountries = Object.values(passport).filter(
    (e) => e.modes.length >= 3 || e.count >= 5
  ).length;
  const effectiveHardClears = Math.max(meta.hardModeClears, hardClearsFromDaily);

  // Explorer XP calculation (deterministic & retroactive)
  const xp =
    stats.totalCompleted * 45 +
    highScoreCount * 25 +
    perfectScoreCount * 40 +
    stats.streak.longest * 60 +
    discoveredCountries * 15 +
    masteredCountries * 25 +
    effectiveHardClears * 50 +
    meta.playlistsCompleted * 60;

  let rankIdx = 0;
  for (let i = 0; i < EXPLORER_RANKS.length; i++) {
    if (xp >= EXPLORER_RANKS[i].minXp) rankIdx = i;
  }
  const rank = EXPLORER_RANKS[rankIdx];
  const nextRank = rankIdx + 1 < EXPLORER_RANKS.length ? EXPLORER_RANKS[rankIdx + 1] : null;
  const progressPct = nextRank
    ? Math.min(
        100,
        Math.max(0, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100))
      )
    : 100;

  const makeBadge = (
    id: string,
    category: BadgeCategory,
    titleEn: string,
    titleNl: string,
    descEn: string,
    descNl: string,
    current: number,
    target: number
  ): AchievementBadge => ({
    id,
    category,
    titleEn,
    titleNl,
    descEn,
    descNl,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
  });

  const badges: AchievementBadge[] = [
    // Streaks & Consistency (4)
    makeBadge(
      'first-day',
      'streaks',
      'First Stamp',
      'Eerste Stempel',
      'Complete your first daily puzzle.',
      'Voltooi je eerste dagpuzzel.',
      stats.totalCompleted,
      1
    ),
    makeBadge(
      'streak-3',
      'streaks',
      '3-Day Compass',
      '3-Dagen Reeks',
      'Keep a daily streak going for 3 days.',
      'Houd 3 dagen achter elkaar een dagreeks vol.',
      stats.streak.longest,
      3
    ),
    makeBadge(
      'streak-7',
      'streaks',
      'Weekly Explorer',
      'Week-Ontdekker',
      'Reach a 7-day daily streak.',
      'Bereik een reeks van 7 dagen op rij.',
      stats.streak.longest,
      7
    ),
    makeBadge(
      'daily-five',
      'streaks',
      'Mini Daily Finisher',
      'Mini Daily 5-voltooier',
      'Complete at least 5 daily games in a single day.',
      'Voltooi minstens 5 dagspellen op één dag.',
      maxGamesInOneDay,
      5
    ),

    // Precision & Mastery (4)
    makeBadge(
      'sharp-eye-5',
      'mastery',
      'Sharp Eye',
      'Scherp Oog',
      'Score 80%+ on 5 completed games.',
      'Scoor 80% of hoger in 5 voltooide spellen.',
      highScoreCount,
      5
    ),
    makeBadge(
      'bullseye-ace',
      'mastery',
      'Precision Ace',
      'Precisie-Aas',
      'Score 95%+ on 3 completed games.',
      'Scoor 95% of hoger in 3 voltooide spellen.',
      perfectScoreCount,
      3
    ),
    makeBadge(
      'hard-mode-debut',
      'mastery',
      'Hard Mode Challenger',
      'Moeilijke-modus-uitdager',
      'Complete a game with Hard Mode enabled.',
      'Voltooi een spel in de Moeilijke modus.',
      effectiveHardClears,
      1
    ),
    makeBadge(
      'hard-mode-veteran',
      'mastery',
      'Blind Map Veteran',
      'Blinde-kaartveteraan',
      'Complete 5 games with Hard Mode enabled.',
      'Voltooi 5 spellen in de Moeilijke modus.',
      effectiveHardClears,
      5
    ),

    // Netherlands & Rail (4)
    makeBadge(
      'rail-conductor',
      'netherlands',
      'NS Conductor',
      'NS-Conducteur',
      'Complete 3 daily Spoor-dle runs.',
      'Voltooi 3 dagelijkse Spoor-dle ritten.',
      spoordleCount,
      3
    ),
    makeBadge(
      'rail-pro',
      'netherlands',
      'Intercity Express',
      'Intercity-Expert',
      'Score 4,500+ points in a single Spoor-dle run.',
      'Scoor 4.500+ punten in één Spoor-dle rit.',
      spoordleBest,
      4500
    ),
    makeBadge(
      'lowlands-expert',
      'netherlands',
      'Lowlands Specialist',
      'Nederland-Kenner',
      'Complete 5 Dutch rail, water, or province games.',
      'Voltooi 5 Nederlandse spoor-, water- of provinciespellen.',
      nlCompletedCount,
      5
    ),
    makeBadge(
      'playlist-host',
      'netherlands',
      'Playlist Runner',
      'Afspeellijst-speler',
      'Complete a Custom Multi-Game Playlist.',
      'Voltooi een eigen afspeellijst met meerdere spellen.',
      meta.playlistsCompleted,
      1
    ),

    // Atlas Explorer (4)
    makeBadge(
      'variety-10',
      'atlas',
      'Polymath Explorer',
      'Alleskenner',
      'Complete 10 different games across dailyglobe.nl.',
      'Voltooi 10 verschillende spellen op dailyglobe.nl.',
      distinctGames.size,
      10
    ),
    makeBadge(
      'landmarks-scout',
      'atlas',
      'World Heritage Scout',
      'Werelderfgoed-Verkenner',
      'Complete a World Landmarks daily game.',
      'Voltooi een dagelijkse ronde Wereldwonderen.',
      landmarksCount,
      1
    ),
    makeBadge(
      'passport-25',
      'atlas',
      '25-Nation Passport',
      'Paspoort: 25 Landen',
      'Stamp 25 unique countries in your Atlas Passport.',
      'Verzamel 25 unieke landen in je Wereldpaspoort.',
      discoveredCountries,
      25
    ),
    makeBadge(
      'passport-100',
      'atlas',
      'Centurion Globetrotter',
      'Wereldreiziger (100+)',
      'Stamp 100 unique countries in your Atlas Passport.',
      'Verzamel 100 unieke landen in je Wereldpaspoort.',
      discoveredCountries,
      100
    ),
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return {
    xp,
    rank,
    nextRank,
    progressPct,
    badges,
    unlockedCount,
    totalBadges: badges.length,
  };
}

/**
 * Checks for newly unlocked badges or rank promotions since last check,
 * marks them as seen in localStorage, and returns the delta for toast notifications.
 */
export function claimNewMilestones(summary: ProgressionSummary): {
  newBadges: AchievementBadge[];
  rankedUpTo: ExplorerRank | null;
} {
  const meta = loadMilestoneMeta();
  const seenSet = new Set(meta.seenBadgeIds);
  const newBadges = summary.badges.filter((b) => b.unlocked && !seenSet.has(b.id));
  const rankedUpTo = summary.rank.level > meta.highestSeenRank ? summary.rank : null;

  if (newBadges.length > 0 || rankedUpTo) {
    saveMilestoneMeta({
      ...meta,
      seenBadgeIds: Array.from(new Set([...meta.seenBadgeIds, ...newBadges.map((b) => b.id)])),
      highestSeenRank: Math.max(meta.highestSeenRank, summary.rank.level),
    });
  }

  return { newBadges, rankedUpTo };
}
