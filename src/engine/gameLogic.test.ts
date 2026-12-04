import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyBundle,
  findShortestBorderPath,
  generateGeoGridPuzzle,
  generateSpoordleRounds,
  getValidCountriesForCell,
  isBorderRouteComplete,
  scoreSpoordleTime,
  scoreSpoordleTransfer,
} from './gameLogic';
import {
  DAILY_ROUNDS,
  HINT_PENALTY,
  SPOORDLE_ROUTES,
  calculateTimeScore,
  checkTransferGuess,
  cleanStationName,
  filterPracticeRoutes,
  formatTime,
  getAllStations,
  getRouteHintText,
  getStationCoords,
} from './spoordleLogic';

test('Original Spoor-dle scoring awards 1000 within ±5m, softens short trips, and applies -100 hint penalty', () => {
  assert.equal(scoreSpoordleTime(45, 45), 1000);
  assert.equal(scoreSpoordleTime(40, 45), 1000);
  assert.equal(scoreSpoordleTime(50, 45), 1000);
  assert.equal(calculateTimeScore(45, 45, true).timeScore, 1000 - HINT_PENALTY);
  assert.ok(scoreSpoordleTime(60, 45) < 1000 && scoreSpoordleTime(60, 45) > 600);
  assert.ok(scoreSpoordleTime(120, 45) < 150);

  // Alias-aware transfer checking
  assert.equal(scoreSpoordleTransfer('Utrecht Centraal', ['Utrecht Centraal', 'Zwolle']), 250);
  assert.equal(scoreSpoordleTransfer('Den Bosch', ["'s-Hertogenbosch"]), 250);
  assert.equal(checkTransferGuess('Utrecht CS', ['Utrecht Centraal']), true);
  assert.equal(scoreSpoordleTransfer('Amsterdam Centraal', ['Utrecht Centraal']), 0);
  assert.equal(scoreSpoordleTransfer(null, ['Utrecht Centraal']), 0);
});

test('Original Spoor-dle NS routes dataset contains 2,500 routes, 396 stations, coordinates & details', () => {
  assert.equal(SPOORDLE_ROUTES.length, 2500);
  const stations = getAllStations(SPOORDLE_ROUTES);
  assert.equal(stations.length, 396);

  const utCoords = getStationCoords('Utrecht Centraal');
  assert.ok(utCoords && utCoords[0] > 52.0 && utCoords[0] < 52.2);

  assert.equal(formatTime(75, 'nl'), '1u 15m');
  assert.equal(formatTime(75, 'en'), '1h 15m');
  assert.equal(formatTime(32, 'nl'), '32 min');
  assert.equal(cleanStationName('Utrecht Centraal (NL)'), 'Utrecht Centraal');

  const directOnly = filterPracticeRoutes(SPOORDLE_ROUTES, 'direct', 'all');
  assert.ok(directOnly.length > 350 && directOnly.every((r) => r.overstappen.length === 0));
  assert.ok(getRouteHintText(SPOORDLE_ROUTES[0], 'nl').includes('overstap'));
});

test('Spoor-dle daily generator is deterministic and returns 5 balanced real NS routes', () => {
  const a = generateSpoordleRounds('2026-12-04', DAILY_ROUNDS);
  const b = generateSpoordleRounds('2026-12-04', DAILY_ROUNDS);
  assert.equal(a.length, 5);
  assert.deepEqual(a, b);
  assert.ok(a.some((r) => r.overstappen.length === 0));
  assert.ok(a.some((r) => r.overstappen.length > 0));
});

test('Border Route BFS finds shortest chain including Eurotunnel & Øresund links', () => {
  const ukToDe = findShortestBorderPath('GB', 'DE');
  assert.deepEqual(ukToDe, ['GB', 'FR', 'DE']);

  const nlToSe = findShortestBorderPath('NL', 'SE');
  assert.deepEqual(nlToSe, ['NL', 'DE', 'DK', 'SE']);

  assert.equal(isBorderRouteComplete('NL', 'SE', ['DE']), false);
  assert.equal(isBorderRouteComplete('NL', 'SE', ['DE', 'DK']), true);
});

test('GeoGrid generator guarantees every single 3x3 cell has at least 2 valid answers', () => {
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
  for (const d of dates) {
    const grid = generateGeoGridPuzzle(d);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const valid = getValidCountriesForCell(grid.rows[r], grid.cols[c]);
        assert.ok(
          valid.length >= 2,
          `Date ${d} cell (${r},${c}) [${grid.rows[r].id} x ${grid.cols[c].id}] only has ${valid.length} valid countries`
        );
      }
    }
  }
});

test('Daily bundle builds complete deterministic targets for all games', () => {
  const bundle = buildDailyBundle('2026-12-04');
  assert.equal(bundle.spoordle.length, 5);
  assert.equal(bundle.pinpointer.length, 5);
  assert.ok(bundle.borderroute.optimalSteps >= 2);
});
