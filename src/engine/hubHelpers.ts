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

export function buildGauntletShareCard(
  dateLabel: string,
  results: Array<{ gameId: GameId; name: string; score: number; maxScore: number }>,
  title = 'Daily Gauntlet'
): string {
  const total = results.reduce((s, r) => s + r.score, 0);
  const max = results.reduce((s, r) => s + r.maxScore, 0);
  const lines = results.map((r) => {
    const ratio = r.maxScore > 0 ? r.score / r.maxScore : 0;
    const blocks = Math.round(ratio * 5);
    const bar = '🟩'.repeat(blocks) + '⬜'.repeat(5 - blocks);
    return `${bar} ${r.name}: ${r.score}`;
  });
  return [
    `dailyglobe.nl — ${title} (${dateLabel})`,
    `Total: ${total} / ${max}`,
    ...lines,
  ].join('\n');
}
