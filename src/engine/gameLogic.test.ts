import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyBundle,
  buildEmojiShareCard,
  buildGauntletShareCard,
  findShortestBorderPath,
  generateCapitalSprintDeck,
  generateDistanceDuelRounds,
  generateDutchStationRounds,
  generateGeoGridPuzzle,
  generateHigherLowerRounds,
  generateMiniDailyGames,
  generateNeighborRushPuzzle,
  generateNlWaterRounds,
  generateSpoordleRounds,
  getValidCountriesForCell,
  isBorderRouteComplete,
  scoreCapitalSprint,
  scoreDutchStationDistance,
  scoreNeighborRush,
  scoreNlWaterDistance,
  scoreSpoordleTime,
  scoreSpoordleTransfer,
} from './gameLogic';
import { GAMES_CATALOG, GameCategory } from '../data/i18n';
import {
  LIVE_SINGLE_ROUND_GAME_IDS,
  MULTIPLAYER_GAME_IDS,
  buildMatchRounds,
  buildStaticChallengeRounds,
  decodeStaticChallenge,
  encodeStaticChallenge,
} from './multiplayerTypes';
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

test('Spoor-dle daily generator is deterministic and returns 5 unique real NS routes', () => {
  const a = generateSpoordleRounds('2026-12-08', DAILY_ROUNDS);
  const b = generateSpoordleRounds('2026-12-08', DAILY_ROUNDS);
  assert.equal(a.length, 5);
  assert.deepEqual(a, b);
  assert.equal(new Set(a.map((r) => `${r.vertrek}->${r.aankomst}`)).size, 5);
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
  assert.equal(bundle.stationpinpointerIds.length, 5);
  assert.ok(bundle.borderroute.optimalSteps >= 2);
  assert.ok(bundle.neighborrushIso2.length === 2);
});

test('Higher or Lower generates deterministic distinct country duels for population and area', () => {
  const roundsA = generateHigherLowerRounds('2026-12-07', 10, 'World');
  const roundsB = generateHigherLowerRounds('2026-12-07', 10, 'World');
  assert.equal(roundsA.length, 10);
  assert.deepEqual(roundsA, roundsB);
  for (const r of roundsA) {
    assert.notEqual(r.left.iso2, r.right.iso2);
    assert.ok(r.leftValue > 0 && r.rightValue > 0);
    assert.equal(r.correctAnswer, r.rightValue >= r.leftValue ? 'higher' : 'lower');
  }
});

test('Neighbor Rush picks countries with 3 to 8 valid borders and scores penalties properly', () => {
  const p = generateNeighborRushPuzzle('2026-12-07', 'World');
  assert.ok(p.neighbors.length >= 3 && p.neighbors.length <= 8);
  assert.equal(scoreNeighborRush(p.neighbors.length, p.neighbors.length, 0), 1000);
  assert.equal(scoreNeighborRush(p.neighbors.length, p.neighbors.length, 2), 850);
  assert.equal(scoreNeighborRush(0, p.neighbors.length, 3), 0);
});

test('Distance Duel generates deterministic 8 city triplets with clear closer city', () => {
  const duels = generateDistanceDuelRounds('2026-12-07', 8, 'World');
  assert.equal(duels.length, 8);
  for (const d of duels) {
    assert.notEqual(d.anchor.id, d.cityA.id);
    assert.notEqual(d.anchor.id, d.cityB.id);
    assert.notEqual(d.cityA.id, d.cityB.id);
    assert.equal(d.closer, d.distanceAKm < d.distanceBKm ? 'A' : 'B');
  }
});

test('Capital Sprint builds 4 unique capital options per question and caps score at 1000', () => {
  const deck = generateCapitalSprintDeck('2026-12-07', 25, 'World');
  assert.equal(deck.length, 25);
  for (const q of deck) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.some((o) => o.iso2 === q.correctIso2));
    const uniqueCaps = new Set(q.options.map((o) => o.capitalEn.toLowerCase()));
    assert.equal(uniqueCaps.size, 4);
  }
  assert.equal(scoreCapitalSprint(10, 5), 550);
  assert.equal(scoreCapitalSprint(25, 20), 1000);
});

test('NS Station Pinpointer picks 5 unique stations and scores Netherlands-scale distances', () => {
  const stations = generateDutchStationRounds('2026-12-07', 5);
  assert.equal(stations.length, 5);
  assert.equal(new Set(stations.map((s) => s.id)).size, 5);
  assert.equal(scoreDutchStationDistance(2, false), 1000);
  assert.equal(scoreDutchStationDistance(2, true), 900);
  assert.ok(scoreDutchStationDistance(20, false) > 650 && scoreDutchStationDistance(20, false) < 850);
  assert.ok(scoreDutchStationDistance(120, false) < 150);
});

test('Mini Daily 5 selects 5 unique deterministic games that rotate across days and build a 5-row share card', () => {
  const validIds = new Set(GAMES_CATALOG.map((g) => g.id));
  const dayA1 = generateMiniDailyGames('2026-12-08');
  const dayA2 = generateMiniDailyGames('2026-12-08');
  const dayB = generateMiniDailyGames('2026-12-09');
  const dayC = generateMiniDailyGames('2026-12-10');

  assert.equal(dayA1.length, 5);
  assert.deepEqual(dayA1, dayA2);
  assert.equal(new Set(dayA1).size, 5);
  for (const id of dayA1) {
    assert.ok(validIds.has(id), `Expected valid GameId, got ${id}`);
  }

  // Consecutive days should rotate rather than repeat identical lineups
  assert.notDeepEqual(dayA1, dayB);
  assert.notDeepEqual(dayB, dayC);

  // Included in daily offline bundle
  const bundle = buildDailyBundle('2026-12-08');
  assert.deepEqual(bundle.miniDailyGames, dayA1);

  // Custom Mini Daily 5 share card has custom header and 5 game rows
  const card = buildGauntletShareCard(
    '2026-12-08',
    dayA1.map((id) => ({ gameId: id, name: id, score: 800, maxScore: 1000 })),
    'Kleine Daily 5'
  );
  const lines = card.split('\n');
  assert.equal(lines[0], 'dailyglobe.nl — Kleine Daily 5 (2026-12-08)');
  assert.equal(lines[1], 'Total: 4000 / 5000');
  assert.equal(lines.length, 7);

  const singleCard = buildEmojiShareCard({
    gameName: 'Spoor-dle',
    dateLabel: 'Daily · 2026-12-08',
    score: 4800,
    maxScore: 6250,
    rows: ['R1 🟩'],
  });
  assert.ok(singleCard.startsWith('dailyglobe.nl — Spoor-dle'));
});

test('NL Wateren & Landschap generates 5 unique Dutch features and scores accurately', () => {
  const roundsA = generateNlWaterRounds('2026-12-08', 5);
  const roundsB = generateNlWaterRounds('2026-12-08', 5);
  assert.equal(roundsA.length, 5);
  assert.deepEqual(roundsA, roundsB);
  assert.equal(new Set(roundsA.map((f) => f.id)).size, 5);
  assert.ok(roundsA.every((f) => f.factNl.length > 30 && f.factEn.length > 30));
  assert.equal(scoreNlWaterDistance(5, false), 1000);
  assert.equal(scoreNlWaterDistance(5, true), 900);
  assert.ok(scoreNlWaterDistance(35, false) > 500 && scoreNlWaterDistance(35, false) < 850);
  assert.ok(scoreNlWaterDistance(160, false) < 120);
});

test('All 18 games define valid categories and Friends supports all 18 games + static challenge links', () => {
  const validCategories = new Set<GameCategory>(['maps', 'countries', 'science', 'rail']);
  assert.equal(GAMES_CATALOG.length, 18);
  for (const g of GAMES_CATALOG) {
    assert.ok(validCategories.has(g.category), `Invalid category on ${g.id}: ${g.category}`);
  }

  assert.equal(MULTIPLAYER_GAME_IDS.length, 18);
  assert.equal(LIVE_SINGLE_ROUND_GAME_IDS.length, 9);

  for (const gid of LIVE_SINGLE_ROUND_GAME_IDS) {
    const rounds = buildMatchRounds('ABCD12', {
      gameSelection: gid,
      roundCount: 3,
      timerSeconds: 30,
      region: 'World',
    });
    assert.equal(rounds.length, 3);
    assert.ok(rounds.every((r) => r.gameId === gid));
  }

  const partyRounds = buildMatchRounds('PARTY9', {
    gameSelection: 'party_mix',
    roundCount: 10,
    timerSeconds: 30,
    region: 'World',
  });
  assert.equal(partyRounds.length, 10);
  assert.equal(new Set(partyRounds.map((r) => r.gameId)).size, 9);

  // 100% static URL-encoded Friend Challenge roundtrip
  const token = encodeStaticChallenge({
    v: 1,
    seed: 'seed-xyz',
    gameSelection: 'party_mix',
    roundCount: 5,
    region: 'Europe',
    hostName: 'Anouk',
    hostColor: '#0D9488',
    hostScore: 4320,
    hostMaxScore: 5000,
    hostRoundScores: [900, 820, 1000, 800, 800],
  });
  const decoded = decodeStaticChallenge(token);
  assert.ok(decoded);
  assert.equal(decoded.hostName, 'Anouk');
  assert.equal(decoded.hostScore, 4320);
  assert.equal(decoded.roundCount, 5);
  assert.equal(decoded.region, 'Europe');

  const staticRounds = buildStaticChallengeRounds('seed-xyz', 'party_mix', 5);
  assert.equal(staticRounds.length, 5);
  assert.equal(new Set(staticRounds.map((r) => r.gameId)).size, 5);
});


