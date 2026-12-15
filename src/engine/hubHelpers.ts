import { GameId } from '../data/i18n';
import { createSeededRng, pickSeeded, shuffleSeeded } from './geoMath';

export type RegionFilter = 'World' | 'Europe' | 'Netherlands';

export const SPOORDLE_START_DATE_MS = new Date('2026-08-14T00:00:00').getTime();

/**
 * Exact spoordle.nl day number since Dag #1 (14-08-2026, local time).
 * Lightweight zero-dataset copy so the landing Hub does not pull spoordleRoutesData.
 */
export function getSpoordleDayNumber(referenceDate: Date | string = new Date()): number {
  const now =
    typeof referenceDate === 'string'
      ? new Date(`${referenceDate}T00:00:00`)
      : referenceDate;
  const diffTime = now.getTime() - SPOORDLE_START_DATE_MS;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 1;
}

export function isDutchGame(gameId: GameId): boolean {
  return (
    gameId === 'spoordle' ||
    gameId === 'stationpinpointer' ||
    gameId === 'nlwater' ||
    gameId === 'nlprovinces'
  );
}

const MINI_DAILY_BUCKETS: readonly (readonly GameId[])[] = [
  ['pinpointer', 'physicalatlas', 'stationpinpointer', 'antipode', 'nlwater', 'nlprovinces', 'landmarks'],
  ['silhouette', 'heatmap', 'borderroute', 'neighborrush'],
  ['coordduel', 'distanceduel', 'higherlower'],
  ['climatedetective', 'flagreveal', 'capitaldeduction'],
  ['spoordle', 'geogrid', 'capitalsprint'],
];

export function generateMiniDailyGames(dateStr: string): GameId[] {
  const rng = createSeededRng(`minidaily:${dateStr}`);
  const picked = MINI_DAILY_BUCKETS.map((bucket) => pickSeeded(bucket, rng));
  return shuffleSeeded(picked, rng);
}

export const DAILY_GAME_MAX_SCORE = 1000;

/**
 * Normalizes any game's raw score onto the unified 0..1000 Daily scale
 * so every game carries equal weight in Mini Daily 5, Daily Gauntlet,
 * and multi-game Friend Challenges.
 */
export function normalizeDailyScore(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || score <= 0 || maxScore <= 0) {
    return 0;
  }
  return Math.min(
    DAILY_GAME_MAX_SCORE,
    Math.max(0, Math.round((score / maxScore) * DAILY_GAME_MAX_SCORE))
  );
}

/**
 * Normalizes stored historical scores for display & statistics.
 * Preserves authentic NS scoring for Spoor-dle while migrating legacy
 * non-Spoor-dle records (e.g. old 5,000-pt pinpointer or 900-pt GeoGrid runs)
 * onto the unified 1,000-pt scale.
 */
export function normalizeStoredGameScore(
  gameId: GameId,
  score: number,
  maxScore?: number
): { score: number; maxScore: number } {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  if (gameId === 'spoordle') {
    const safeMax = maxScore && Number.isFinite(maxScore) && maxScore > 0 ? Math.round(maxScore) : 6000;
    return { score: safeScore, maxScore: safeMax };
  }
  if (maxScore && Number.isFinite(maxScore) && maxScore > 0 && maxScore !== DAILY_GAME_MAX_SCORE) {
    return {
      score: normalizeDailyScore(safeScore, maxScore),
      maxScore: DAILY_GAME_MAX_SCORE,
    };
  }
  return {
    score: Math.min(DAILY_GAME_MAX_SCORE, safeScore),
    maxScore: DAILY_GAME_MAX_SCORE,
  };
}

export function buildGauntletShareCard(
  dateLabel: string,
  results: Array<{ gameId: GameId; name: string; score: number; maxScore: number }>,
  title = 'Daily Gauntlet'
): string {
  const normalizedRows = results.map((r) => ({
    ...r,
    normalizedScore: normalizeDailyScore(r.score, r.maxScore),
  }));
  const total = normalizedRows.reduce((s, r) => s + r.normalizedScore, 0);
  const max = normalizedRows.length * DAILY_GAME_MAX_SCORE;
  const lines = normalizedRows.map((r) => {
    const ratio = r.normalizedScore / DAILY_GAME_MAX_SCORE;
    const blocks = Math.max(0, Math.min(5, Math.round(ratio * 5)));
    const bar = '🟩'.repeat(blocks) + '⬜'.repeat(5 - blocks);
    return `${bar} ${r.name}: ${r.normalizedScore}`;
  });
  return [
    `dailyglobe.nl — ${title} (${dateLabel})`,
    `Total: ${total} / ${max}`,
    ...lines,
  ].join('\n');
}
