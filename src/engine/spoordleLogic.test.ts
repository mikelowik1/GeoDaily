import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_ROUNDS,
  SPOORDLE_ROUTES,
  buildSpoordleShareText,
  generateDailyRoutes,
  generateSpoordleRoutes,
  getDateStringForDay,
  getDayNumber,
  getIsoDateForDay,
  getRouteComposition,
} from './spoordleLogic';
import { RouteItem } from '../data/spoordleRoutesData';

/**
 * Independent reference implementation copied verbatim from spoordle.nl spec
 * to guarantee 100% bit-for-bit parity on every single day.
 */
function referenceSpoordleGenerateDailyRoutes(
  dayNum: number,
  allRoutes: readonly RouteItem[]
): RouteItem[] {
  const START_DATE = new Date('2026-08-14T00:00:00');
  const date = new Date(START_DATE.getTime());
  date.setDate(date.getDate() + (dayNum - 1));
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const seedStr = `${dd}-${mm}-${yyyy}`;

  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }

  const m = 0x80000000;
  const a = 1103515245;
  const c = 12345;
  let state = Math.abs(hash) || 1;
  function nextInt() {
    state = (a * state + c) % m;
    return state;
  }

  const selected: RouteItem[] = [];
  const tempRoutes = [...allRoutes];
  const count = Math.min(DAILY_ROUNDS, tempRoutes.length);
  for (let i = 0; i < count; i++) {
    const index = nextInt() % tempRoutes.length;
    selected.push(tempRoutes[index]);
    tempRoutes.splice(index, 1);
  }
  return selected;
}

test('spoordle.nl day number and DD-MM-JJJJ seed formatting match exact spec', () => {
  assert.equal(getDayNumber('2026-08-14'), 1);
  assert.equal(getDateStringForDay(1), '14-08-2026');
  assert.equal(getIsoDateForDay(1), '2026-08-14');

  // Pre-start dates clamp to Day #1
  assert.equal(getDayNumber('2026-08-01'), 1);

  // Day #117 = 8 dec 2026 (matches spoordle.nl screenshot)
  assert.equal(getDayNumber('2026-12-08'), 117);
  assert.equal(getDateStringForDay(117), '08-12-2026');
  assert.equal(getIsoDateForDay(117), '2026-12-08');
});

test('generateDailyRoutes & generateSpoordleRoutes match spoordle.nl reference 1-to-1 across days', () => {
  const daysToVerify = [1, 2, 15, 42, 100, 117, 118, 250, 365];
  for (const dayNum of daysToVerify) {
    const expected = referenceSpoordleGenerateDailyRoutes(dayNum, SPOORDLE_ROUTES);
    const byDayNum = generateDailyRoutes(dayNum, SPOORDLE_ROUTES);
    const isoDate = getIsoDateForDay(dayNum);
    const byIsoSeed = generateSpoordleRoutes(isoDate, DAILY_ROUNDS, SPOORDLE_ROUTES);

    assert.equal(byDayNum.length, 5);
    assert.deepEqual(byDayNum, expected, `Day #${dayNum} mismatch in generateDailyRoutes`);
    assert.deepEqual(byIsoSeed, expected, `ISO ${isoDate} mismatch in generateSpoordleRoutes`);
  }
});

test('Dag #117 (2026-12-08) matches spoordle.nl board composition: 1 rechtstreeks, 4 met overstap, 6.000 pt max', () => {
  const routes = generateDailyRoutes(117, SPOORDLE_ROUTES);
  const comp = getRouteComposition(routes);

  assert.equal(routes.length, 5);
  assert.equal(comp.directCount, 1);
  assert.equal(comp.transferCount, 4);
  assert.equal(comp.maxScore, 6000);
  assert.equal(routes[0].vertrek, 'Haarlem');
  assert.equal(routes[0].aankomst, 'Rotterdam Centraal');
});

test('Spoor-dle challenge seed is deterministic and share text uses dailyglobe.nl branding', () => {
  const c1 = generateSpoordleRoutes('challenge:RAIL42', 5, SPOORDLE_ROUTES);
  const c2 = generateSpoordleRoutes('challenge:RAIL42', 5, SPOORDLE_ROUTES);
  assert.equal(c1.length, 5);
  assert.deepEqual(c1, c2);

  const shareText = buildSpoordleShareText({
    modeLabel: 'Dagelijkse Uitdaging',
    dayNum: 117,
    maxScore: 6000,
    lang: 'nl',
    scores: [
      {
        timeScore: 1000,
        bonusScore: 0,
        guess: 55,
        realTime: 55,
        vertrek: 'Haarlem',
        aankomst: 'Rotterdam Centraal',
        hadTransfer: false,
        transferCorrect: false,
        hintUsed: false,
      },
    ],
  });

  assert.ok(shareText.includes('Spoor-dle #117'));
  assert.ok(shareText.includes('dailyglobe.nl'));
});
