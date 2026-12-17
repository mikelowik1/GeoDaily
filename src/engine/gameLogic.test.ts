import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DAILY_GAME_MAX_SCORE,
  buildDailyBundle,
  buildEmojiShareCard,
  buildGauntletShareCard,
  evaluateCapitalDeduction,
  evaluateCountryGuess,
  findShortestBorderPath,
  generateCapitalSprintDeck,
  generateDistanceDuelRounds,
  generateDutchStationRounds,
  generateGeoGridPuzzle,
  generateHigherLowerRounds,
  generateMiniDailyGames,
  generateNeighborRushPuzzle,
  generateNlProvinceRounds,
  generateNlWaterRounds,
  generateSpoordleRounds,
  getCountrySelectionWeight,
  getHeatMapColor,
  getValidCountriesForCell,
  isBorderRouteComplete,
  normalizeDailyScore,
  normalizeStoredGameScore,
  pickCountryForGame,
  scoreCapitalSprint,
  scoreDutchStationDistance,
  scoreGeoGrid,
  scoreNeighborRush,
  scoreNlProvinceRound,
  scoreNlWaterDistance,
  scorePinpointDistance,
  scoreSpoordleTime,
  scoreSpoordleTransfer,
} from './gameLogic';
import { scoreAntipodeDistance, scorePhysicalFeatureDistance } from './realGeoLogic';
import { NL_PROVINCES, NL_PROVINCE_CITIES } from '../data/nlProvincesData';
import {
  WORLD_LANDMARKS,
  generateLandmarkRounds,
  scoreLandmarkDistance,
} from '../data/worldLandmarksData';
import { getPassportQuickSummary, mergeAtlasPassport } from '../utils/passportStorage';
import {
  appendShareUrlIfMissing,
  getGameShareUrl,
  getRoundScoreEmoji,
} from '../utils/shareUtils';
import {
  COUNTRIES,
  COUNTRY_AREA_KM2,
  COUNTRY_BY_ISO2,
  formatAreaKm2,
  formatPopulation,
} from '../data/countries';
import { WORLD_QUIZ_COUNTRIES } from '../data/worldQuizData';
import { FLAG_COUNTRY_ISO2S, FLAG_SPECS } from '../data/flags';
import { GAMES_CATALOG, GameCategory, UI_TEXT, formatContinent } from '../data/i18n';
import {
  CURATED_PLAYLIST_PRESETS,
  LIVE_SINGLE_ROUND_GAME_IDS,
  MAX_GROUP_CHAIN_ENTRIES,
  MULTIPLAYER_GAME_IDS,
  appendChallengeEntry,
  buildCustomPlaylistRounds,
  buildCustomPlaylistUrl,
  buildMatchRounds,
  buildStaticChallengeRounds,
  buildStaticChallengeUrl,
  decodeCustomPlaylist,
  decodeStaticChallenge,
  encodeCustomPlaylist,
  encodeStaticChallenge,
  getChallengeEntries,
} from './multiplayerTypes';
import { computeRivalSummaries } from '../utils/challengeHistory';
import { parseRouteFromLocation } from '../utils/router';
import { EXPLORER_RANKS, evaluateProgression } from './progressionLogic';
import {
  DailyProgressMap,
  computeGlobalStats,
  exportProgressJson,
  exportRecoveryCode,
  importRecoveryCode,
  loadBackupMeta,
  loadDailyProgress,
  saveDailyResult,
  savePrefs,
  saveProfile,
} from '../utils/storage';
import {
  buildCountryContextMap,
  getCountryFeatureByNumeric,
  getMainlandSilhouetteFeature,
  getWorldFeatures,
  hasCountryPolygon,
  projectCountrySilhouette,
} from '../utils/worldGeo';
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

test('NS Station Pinpointer picks 5 unique stations and scores Netherlands-scale distances (200 pts/round)', () => {
  const stations = generateDutchStationRounds('2026-12-07', 5);
  assert.equal(stations.length, 5);
  assert.equal(new Set(stations.map((s) => s.id)).size, 5);
  assert.equal(scoreDutchStationDistance(2, false), 200);
  assert.equal(scoreDutchStationDistance(2, true), 180);
  assert.ok(scoreDutchStationDistance(20, false) > 130 && scoreDutchStationDistance(20, false) < 170);
  assert.ok(scoreDutchStationDistance(120, false) < 35);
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

test('NL Wateren & Landschap generates 5 unique Dutch features and scores accurately (200 pts/round)', () => {
  const roundsA = generateNlWaterRounds('2026-12-08', 5);
  const roundsB = generateNlWaterRounds('2026-12-08', 5);
  assert.equal(roundsA.length, 5);
  assert.deepEqual(roundsA, roundsB);
  assert.equal(new Set(roundsA.map((f) => f.id)).size, 5);
  assert.ok(roundsA.every((f) => f.factNl.length > 30 && f.factEn.length > 30));
  assert.equal(scoreNlWaterDistance(5, false), 200);
  assert.equal(scoreNlWaterDistance(5, true), 180);
  assert.ok(scoreNlWaterDistance(35, false) > 100 && scoreNlWaterDistance(35, false) < 170);
  assert.ok(scoreNlWaterDistance(160, false) < 35);
});

test('NL Provincies & Steden covers all 12 provinces & 48 cities, generates 5 distinct-province rounds, and scores province + pin', () => {
  assert.equal(NL_PROVINCES.length, 12);
  assert.equal(NL_PROVINCE_CITIES.length, 48);
  const provinceCounts = new Map<string, number>();
  for (const city of NL_PROVINCE_CITIES) {
    provinceCounts.set(city.provinceId, (provinceCounts.get(city.provinceId) ?? 0) + 1);
  }
  assert.equal(provinceCounts.size, 12);

  const roundsA = generateNlProvinceRounds('2026-12-09', 5);
  const roundsB = generateNlProvinceRounds('2026-12-09', 5);
  assert.equal(roundsA.length, 5);
  assert.deepEqual(roundsA, roundsB);
  assert.equal(new Set(roundsA.map((c) => c.provinceId)).size, 5);
  assert.ok(roundsA.every((c) => c.factNl.length > 25 && c.factEn.length > 25));

  const perfect = scoreNlProvinceRound(true, 2, false);
  assert.equal(perfect.provinceScore, 50);
  assert.equal(perfect.pinScore, 150);
  assert.equal(perfect.totalScore, 200);

  const withHint = scoreNlProvinceRound(true, 2, true);
  assert.equal(withHint.totalScore, 180);

  const wrongProvince = scoreNlProvinceRound(false, 25, false);
  assert.equal(wrongProvince.provinceScore, 0);
  assert.ok(wrongProvince.pinScore > 60 && wrongProvince.pinScore < 130);
  assert.equal(wrongProvince.totalScore, wrongProvince.pinScore);

  const bundle = buildDailyBundle('2026-12-09');
  assert.equal(bundle.nlprovincesIds.length, 5);
});

test('Atlas Passport summary & merge helpers aggregate mastered countries cleanly', () => {
  const merged = mergeAtlasPassport({
    NL: { count: 4, modes: ['silhouette', 'flagreveal'], firstMasteredAt: 1000, lastPlayed: '2026-12-09' },
    BE: { count: 6, modes: ['silhouette', 'typing:flags', 'heatmap'], firstMasteredAt: 2000, lastPlayed: '2026-12-09' },
  });
  const summary = getPassportQuickSummary(merged);
  assert.equal(summary.discoveredCount, 2);
  assert.equal(summary.masteredCount, 1);
  assert.equal(summary.totalCountries, 197);
});

test('World Landmarks & Wonders covers 48 curated UNESCO sites, generates deterministic 5-round sets, and scores distances', () => {
  assert.equal(WORLD_LANDMARKS.length, 48);
  const roundsA = generateLandmarkRounds('2026-12-10', 5, 'World');
  const roundsB = generateLandmarkRounds('2026-12-10', 5, 'World');
  assert.equal(roundsA.length, 5);
  assert.deepEqual(roundsA, roundsB);
  assert.equal(new Set(roundsA.map((l) => l.id)).size, 5);
  assert.ok(roundsA.every((l) => l.factNl.length > 25 && l.factEn.length > 25 && l.countryIso2.length === 2));

  assert.equal(scoreLandmarkDistance(15, 'World', false), 200);
  assert.equal(scoreLandmarkDistance(15, 'World', true), 170);
  assert.ok(scoreLandmarkDistance(300, 'World', false) > 130 && scoreLandmarkDistance(300, 'World', false) < 190);
  assert.ok(scoreLandmarkDistance(6000, 'World', false) < 30);

  const bundle = buildDailyBundle('2026-12-10');
  assert.equal(bundle.landmarksIds.length, 5);
});

test('All 20 games define valid categories, Netherlands bundles all 4 Dutch games, 3-level difficulties are balanced, and Friends supports all 20 games', () => {
  const validCategories = new Set<GameCategory>(['netherlands', 'maps', 'countries', 'science']);
  const validDifficulties = new Set(['easy', 'medium', 'challenging']);
  assert.equal(GAMES_CATALOG.length, 20);
  for (const g of GAMES_CATALOG) {
    assert.ok(validCategories.has(g.category), `Invalid category on ${g.id}: ${g.category}`);
    assert.ok(validDifficulties.has(g.difficulty), `Invalid difficulty on ${g.id}: ${g.difficulty}`);
  }
  const nlGames = GAMES_CATALOG.filter((g) => g.category === 'netherlands').map((g) => g.id).sort();
  assert.deepEqual(nlGames, ['nlprovinces', 'nlwater', 'spoordle', 'stationpinpointer']);
  assert.ok(GAMES_CATALOG.filter((g) => g.difficulty === 'easy').length >= 5);
  assert.ok(GAMES_CATALOG.filter((g) => g.difficulty === 'medium').length >= 5);
  assert.ok(GAMES_CATALOG.filter((g) => g.difficulty === 'challenging').length >= 5);

  assert.equal(MULTIPLAYER_GAME_IDS.length, 20);
  assert.equal(LIVE_SINGLE_ROUND_GAME_IDS.length, 11);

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
  assert.equal(new Set(partyRounds.map((r) => r.gameId)).size, 10);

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

  // 100% static Custom Multi-Game Playlist roundtrip + presets + malformed rejection
  assert.equal(CURATED_PLAYLIST_PRESETS.length, 4);
  const plToken = encodeCustomPlaylist({
    v: 2,
    seed: 'pl-2026',
    title: 'Wereldkaarten Pro',
    games: ['landmarks', 'pinpointer', 'physicalatlas', 'antipode'],
    region: 'World',
    hardMode: true,
    hostName: 'Sanne',
    hostColor: '#003082',
    hostScore: 3450,
    hostMaxScore: 4000,
    hostRoundScores: [920, 880, 850, 800],
  });
  const decodedPl = decodeCustomPlaylist(plToken);
  assert.ok(decodedPl);
  assert.equal(decodedPl.title, 'Wereldkaarten Pro');
  assert.deepEqual(decodedPl.games, ['landmarks', 'pinpointer', 'physicalatlas', 'antipode']);
  assert.equal(decodedPl.hardMode, true);
  assert.equal(decodedPl.hostScore, 3450);

  const plRounds = buildCustomPlaylistRounds(decodedPl);
  assert.equal(plRounds.length, 4);
  assert.equal(plRounds[0].gameId, 'landmarks');
  assert.equal(decodeCustomPlaylist('not-a-valid-token!!!'), null);
});

test('Explorer Ranks & 16 Achievement Badges evaluate XP, Hard Mode, Landmarks & Playlists deterministically', () => {
  assert.equal(EXPLORER_RANKS.length, 8);
  const progress: DailyProgressMap = {
    '2026-12-08': {
      spoordle: { gameId: 'spoordle', date: '2026-12-08', status: 'completed', score: 4800, maxScore: 5000, completedAt: 1 },
      landmarks: { gameId: 'landmarks', date: '2026-12-08', status: 'completed', score: 4600, maxScore: 5000, completedAt: 2, hardMode: true },
    },
    '2026-12-09': {
      spoordle: { gameId: 'spoordle', date: '2026-12-09', status: 'completed', score: 4200, maxScore: 5000, completedAt: 3 },
      nlprovinces: { gameId: 'nlprovinces', date: '2026-12-09', status: 'completed', score: 4900, maxScore: 5000, completedAt: 4 },
    },
    '2026-12-10': {
      spoordle: { gameId: 'spoordle', date: '2026-12-10', status: 'completed', score: 4400, maxScore: 5000, completedAt: 5 },
      nlwater: { gameId: 'nlwater', date: '2026-12-10', status: 'completed', score: 4800, maxScore: 5000, completedAt: 6 },
      pinpointer: { gameId: 'pinpointer', date: '2026-12-10', status: 'completed', score: 4500, maxScore: 5000, completedAt: 7 },
      silhouette: { gameId: 'silhouette', date: '2026-12-10', status: 'completed', score: 1000, maxScore: 1000, completedAt: 8 },
      flagreveal: { gameId: 'flagreveal', date: '2026-12-10', status: 'completed', score: 900, maxScore: 1000, completedAt: 9 },
    },
  };
  const stats = computeGlobalStats(progress, '2026-12-10');
  const summary = evaluateProgression({
    dailyProgress: progress,
    stats,
    passport: {},
    meta: {
      hardModeClears: 1,
      hardModeGameIds: ['landmarks'],
      seenBadgeIds: [],
      highestSeenRank: 1,
      playlistsCompleted: 1,
    },
    todayStr: '2026-12-10',
  });

  assert.equal(summary.totalBadges, 16);
  assert.ok(summary.xp >= 750);
  assert.ok(summary.rank.level >= 3);
  const unlockedIds = new Set(summary.badges.filter((b) => b.unlocked).map((b) => b.id));
  assert.ok(unlockedIds.has('first-day'));
  assert.ok(unlockedIds.has('streak-3'));
  assert.ok(unlockedIds.has('daily-five'));
  assert.ok(unlockedIds.has('hard-mode-debut'));
  assert.ok(unlockedIds.has('rail-conductor'));
  assert.ok(unlockedIds.has('rail-pro'));
  assert.ok(unlockedIds.has('lowlands-expert'));
  assert.ok(unlockedIds.has('playlist-host'));
  assert.ok(unlockedIds.has('landmarks-scout'));
});

test('All 197 sovereign countries are represented everywhere with symmetric borders, 197 flags, and 197 areas', () => {
  assert.equal(COUNTRIES.length, 197);
  assert.equal(WORLD_QUIZ_COUNTRIES.length, 197);

  const countryIso2s = new Set(COUNTRIES.map((c) => c.iso2));
  const quizIso2s = new Set(WORLD_QUIZ_COUNTRIES.map((c) => c.iso2));
  assert.equal(countryIso2s.size, 197);
  assert.deepEqual(countryIso2s, quizIso2s);

  // Every country has an offline SVG flag and positive area entry
  assert.equal(FLAG_COUNTRY_ISO2S.length, 197);
  for (const c of COUNTRIES) {
    assert.ok(FLAG_SPECS[c.iso2], `Missing SVG flag spec for ${c.iso2} (${c.nameEn})`);
    const area = COUNTRY_AREA_KM2[c.iso2];
    assert.ok(typeof area === 'number' && area > 0, `Missing or invalid area for ${c.iso2}`);
    assert.ok(c.nameEn.length > 0 && c.nameNl.length > 0, `Missing names for ${c.iso2}`);
    assert.ok(c.capitalEn.length > 0 && c.capitalNl.length > 0, `Missing capitals for ${c.iso2}`);
    assert.ok(c.populationM > 0, `Invalid population for ${c.iso2}`);

    // Symmetric borders check (no dangling or one-way links)
    for (const neighborIso2 of c.borders) {
      const neighbor = COUNTRY_BY_ISO2.get(neighborIso2);
      assert.ok(neighbor, `Unknown neighbor ${neighborIso2} on ${c.iso2}`);
      assert.ok(
        neighbor.borders.includes(c.iso2),
        `Asymmetric border: ${c.iso2} lists ${neighborIso2}, but ${neighborIso2} does not list ${c.iso2}`
      );
    }
  }

  // Microstates exist and format cleanly without rounding to 0
  const vatican = COUNTRY_BY_ISO2.get('VA')!;
  const monaco = COUNTRY_BY_ISO2.get('MC')!;
  const nauru = COUNTRY_BY_ISO2.get('NR')!;
  const kosovo = COUNTRY_BY_ISO2.get('XK')!;
  assert.ok(vatican && monaco && nauru && kosovo);
  assert.equal(formatPopulation(vatican.populationM, 'en'), '800');
  assert.equal(formatPopulation(monaco.populationM, 'nl'), '39k');
  assert.equal(formatAreaKm2(COUNTRY_AREA_KM2.VA, 'en'), '0.49 km²');
  assert.equal(formatAreaKm2(COUNTRY_AREA_KM2.MC, 'nl'), '2,02 km²');

  // Full 197-country Capital Sprint deck builds cleanly
  const fullDeck = generateCapitalSprintDeck('2026-12-09', 197, 'World');
  assert.equal(fullDeck.length, 197);
  assert.equal(new Set(fullDeck.map((q) => q.country.iso2)).size, 197);

  // Flag Reveal & Silhouette can pick deterministically across all 197 nations
  const pickedFlag = pickCountryForGame('flagreveal', '2026-12-09', 'World');
  assert.ok(FLAG_SPECS[pickedFlag.iso2]);
});

test('Bilingual GeoGrid and Capital Deduction respect Dutch and English names & capitals', () => {
  const austria = COUNTRY_BY_ISO2.get('AT')!; // Vienna / Wenen, Austria / Oostenrijk
  const poland = COUNTRY_BY_ISO2.get('PL')!; // Warsaw / Warschau
  const vatican = COUNTRY_BY_ISO2.get('VA')!;
  const monaco = COUNTRY_BY_ISO2.get('MC')!;

  // In Dutch: Wenen & Warschau both start with W; in English: Vienna (V) vs Warsaw (W)
  const nlFb = evaluateCapitalDeduction(poland, austria, 'nl');
  const enFb = evaluateCapitalDeduction(poland, austria, 'en');
  assert.equal(nlFb.capitalInitialMatch, true);
  assert.equal(enFb.capitalInitialMatch, false);

  // Microstate population comparison does not collapse to equal
  const microFb = evaluateCapitalDeduction(vatican, monaco, 'en');
  assert.equal(microFb.populationCompare, 'higher');

  // GeoGrid guarantees identical criteria & >=2 valid countries per cell in BOTH Dutch and English
  for (const date of ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09']) {
    const gridNl = generateGeoGridPuzzle(date, 'nl');
    const gridEn = generateGeoGridPuzzle(date, 'en');
    assert.deepEqual(
      gridNl.rows.map((r) => r.id),
      gridEn.rows.map((r) => r.id)
    );
    assert.deepEqual(
      gridNl.cols.map((c) => c.id),
      gridEn.cols.map((c) => c.id)
    );
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        assert.ok(getValidCountriesForCell(gridNl.rows[r], gridNl.cols[c], 'nl').length >= 2);
        assert.ok(getValidCountriesForCell(gridEn.rows[r], gridEn.cols[c], 'en').length >= 2);
      }
    }
  }
});

test('50m Natural Earth vector geometry, mainland silhouettes, context maps, and 197 official SVG flags', () => {
  const allFeatures = getWorldFeatures();
  assert.ok(allFeatures.length >= 230, `Expected 50m world atlas (>=230 features), got ${allFeatures.length}`);

  // 196 of 197 sovereign nations have dedicated 50m polygons (only Tuvalu lacks one in 50m)
  let polygonCount = 0;
  for (const c of COUNTRIES) {
    if (hasCountryPolygon(c.isoNumeric)) {
      polygonCount += 1;
    }
    const flagPath = path.resolve(process.cwd(), 'public', 'flags', `${c.iso2}.svg`);
    assert.ok(fs.existsSync(flagPath), `Missing official SVG flag asset: public/flags/${c.iso2}.svg`);
    assert.ok(fs.statSync(flagPath).size > 50, `Empty SVG flag asset: public/flags/${c.iso2}.svg`);
  }
  assert.ok(polygonCount >= 196, `Expected >= 196 sovereign country polygons in 50m, got ${polygonCount}`);

  // Verify mainland silhouette filtering & equal-area SVG path projection on tricky countries
  const trickyIso2s = ['NL', 'FR', 'US', 'RU', 'FJ', 'KI', 'IT', 'NO', 'CL', 'NZ', 'SG', 'MT', 'XK'];
  for (const iso2 of trickyIso2s) {
    const country = COUNTRY_BY_ISO2.get(iso2)!;
    const feat = getCountryFeatureByNumeric(country.isoNumeric);
    assert.ok(feat, `Expected 50m feature for ${iso2}`);
    const mainland = getMainlandSilhouetteFeature(feat, iso2);
    const projected = projectCountrySilhouette(mainland, 400, 320, 34);
    assert.ok(projected.pathD.startsWith('M') && projected.pathD.length > 20, `Invalid SVG silhouette path for ${iso2}`);
    assert.ok(Number.isFinite(projected.scale) && projected.scale > 0, `Invalid scale for ${iso2}`);

    const ctx = buildCountryContextMap(mainland, country.isoNumeric, allFeatures, 400, 320);
    assert.ok(ctx.paths.some((p) => p.isTarget), `Context map missing target highlight for ${iso2}`);
    assert.ok(ctx.paths.length >= 2, `Context map should show surrounding context for ${iso2}`);
  }

  // Netherlands & France mainland silhouettes should center in Europe, not mid-Atlantic
  const frFeat = getCountryFeatureByNumeric(COUNTRY_BY_ISO2.get('FR')!.isoNumeric)!;
  const frProj = projectCountrySilhouette(getMainlandSilhouetteFeature(frFeat, 'FR'));
  assert.ok(frProj.centerLon > -5 && frProj.centerLon < 10, `France silhouette centroid lon out of Europe: ${frProj.centerLon}`);
  assert.ok(frProj.centerLat > 42 && frProj.centerLat < 52, `France silhouette centroid lat out of Europe: ${frProj.centerLat}`);

  const nlFeat = getCountryFeatureByNumeric(COUNTRY_BY_ISO2.get('NL')!.isoNumeric)!;
  const nlProj = projectCountrySilhouette(getMainlandSilhouetteFeature(nlFeat, 'NL'));
  assert.ok(nlProj.centerLon > 3 && nlProj.centerLon < 8, `NL silhouette centroid lon out of Europe: ${nlProj.centerLon}`);
  assert.ok(nlProj.centerLat > 50 && nlProj.centerLat < 54, `NL silhouette centroid lat out of Europe: ${nlProj.centerLat}`);
});

test('Heat Map detects bordering countries as Neighbouring / Buurland regardless of centroid distance', () => {
  const laos = COUNTRY_BY_ISO2.get('LA')!;
  const thailand = COUNTRY_BY_ISO2.get('TH')!;
  const vietnam = COUNTRY_BY_ISO2.get('VN')!;
  const nepal = COUNTRY_BY_ISO2.get('NP')!;
  const russia = COUNTRY_BY_ISO2.get('RU')!;
  const china = COUNTRY_BY_ISO2.get('CN')!;

  const thFb = evaluateCountryGuess(thailand, laos);
  const vnFb = evaluateCountryGuess(vietnam, laos);
  const npFb = evaluateCountryGuess(nepal, laos);
  const selfFb = evaluateCountryGuess(laos, laos);
  const ruCnFb = evaluateCountryGuess(russia, china);

  assert.equal(thFb.isNeighbor, true);
  assert.equal(vnFb.isNeighbor, true);
  assert.equal(npFb.isNeighbor, false);
  assert.equal(selfFb.isCorrect, true);
  assert.equal(selfFb.isNeighbor, false);
  assert.equal(ruCnFb.isNeighbor, true);

  const neighborHeat = getHeatMapColor(ruCnFb.distanceKm, false, false, ruCnFb.isNeighbor);
  assert.equal(neighborHeat.labelEn, 'Neighbouring');
  assert.equal(neighborHeat.labelNl, 'Buurland');

  const neighborHeatCb = getHeatMapColor(thFb.distanceKm, false, true, thFb.isNeighbor);
  assert.equal(neighborHeatCb.labelEn, 'Neighbouring');
  assert.equal(neighborHeatCb.labelNl, 'Buurland');

  const scorchingHeat = getHeatMapColor(472, false, false, false);
  assert.equal(scorchingHeat.labelEn, 'Scorching');
});

test('Weighted country selection keeps all 197 nations eligible while lowering tiny island & microstate frequency', () => {
  // Every single country still has a positive selection weight
  for (const c of COUNTRIES) {
    const w = getCountrySelectionWeight(c);
    assert.ok(w > 0 && w <= 1, `Expected weight in (0, 1] for ${c.iso2}, got ${w}`);
  }

  // Tiny island nations & microstates are weighted lower than standard nations
  assert.ok(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('TV')!) < 0.2);
  assert.ok(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('NR')!) < 0.2);
  assert.ok(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('KN')!) < 0.2);
  assert.ok(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('VA')!) < 0.25);
  assert.equal(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('NL')!), 1);
  assert.equal(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('JP')!), 1);
  assert.equal(getCountrySelectionWeight(COUNTRY_BY_ISO2.get('BR')!), 1);

  // Across 1,000 deterministic seeds, tiny microstates/islands still appear, but far less than uniform (~18%)
  let smallCount = 0;
  for (let i = 0; i < 1000; i++) {
    const picked = pickCountryForGame('heatmap', `weight-sample-${i}`, 'World');
    if (getCountrySelectionWeight(picked) < 1) {
      smallCount += 1;
    }
  }
  assert.ok(smallCount >= 15, `Expected small nations to still appear occasionally, got ${smallCount}/1000`);
  assert.ok(smallCount <= 90, `Expected small nations to appear < 9% of draws, got ${smallCount}/1000`);
});

test('Spoiler-free share cards format percentages, attach direct game URLs, and avoid URL duplication', () => {
  const url = getGameShareUrl('heatmap');
  assert.equal(url, 'https://dailyglobe.nl/warmtekaart');

  const card = buildEmojiShareCard({
    gameName: 'Heat Map',
    dateLabel: 'Daily · 2026-12-12',
    score: 840,
    maxScore: 1000,
    rows: ['🟦🟨🟧🔥🎯 (5)'],
    url,
  });

  const lines = card.split('\n');
  assert.equal(lines[0], 'dailyglobe.nl — Heat Map (Daily · 2026-12-12)');
  assert.equal(lines[1], 'Score: 840 / 1000 (84%)');
  assert.equal(lines[2], '🟦🟨🟧🔥🎯 (5)');
  assert.equal(lines[3], 'https://dailyglobe.nl/warmtekaart');

  // Calling appendShareUrlIfMissing must not duplicate an already-attached URL
  assert.equal(appendShareUrlIfMissing(card, 'heatmap'), card);
  // Appending to a card without URL attaches the game URL
  const bare = 'dailyglobe.nl — Heat Map (Daily)\nScore: 840 / 1000 (84%)';
  assert.ok(appendShareUrlIfMissing(bare, 'heatmap').endsWith('https://dailyglobe.nl/warmtekaart'));

  // Colorblind-aware round score emojis
  assert.equal(getRoundScoreEmoji(950, false), '🎯');
  assert.equal(getRoundScoreEmoji(750, false), '🟩');
  assert.equal(getRoundScoreEmoji(750, true), '🟦');
  assert.equal(getRoundScoreEmoji(200, false), '🟥');
  assert.equal(getRoundScoreEmoji(200, true), '🟧');
});

test('Neighbor Rush reports accurate microstateNeighborCount and GeoGrid prefers >= 3 valid countries per cell', () => {
  for (let i = 0; i < 20; i++) {
    const puzzle = generateNeighborRushPuzzle(`nr-micro-${i}`, 'Europe');
    const expectedMicros = puzzle.neighbors.filter((iso) => (COUNTRY_AREA_KM2[iso] ?? 10000) < 1000).length;
    assert.equal(puzzle.microstateNeighborCount, expectedMicros);
    assert.ok(puzzle.neighbors.length >= 3 && puzzle.neighbors.length <= 8);
  }

  // GeoGrid prefers >= 3 valid countries per cell on freshly generated boards
  let cellsWithThreePlus = 0;
  let totalCells = 0;
  for (const date of ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']) {
    const grid = generateGeoGridPuzzle(date, 'en');
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const count = getValidCountriesForCell(grid.rows[r], grid.cols[c], 'en').length;
        assert.ok(count >= 2);
        if (count >= 3) cellsWithThreePlus += 1;
        totalCells += 1;
      }
    }
  }
  assert.equal(cellsWithThreePlus, totalCells, 'Expected all sampled GeoGrid cells to have >= 3 valid answers');
});

test('Static Friend Challenge tokens preserve exactSeed and hardMode while staying backwards-compatible', () => {
  const token = encodeStaticChallenge({
    v: 1,
    seed: '2026-12-14',
    gameSelection: 'heatmap',
    roundCount: 1,
    region: 'Europe',
    hardMode: true,
    exactSeed: true,
    hostName: 'Bram',
    hostColor: '#003082',
    hostScore: 910,
    hostMaxScore: 1000,
    hostRoundScores: [910],
  });
  const decoded = decodeStaticChallenge(token);
  assert.ok(decoded);
  assert.equal(decoded.seed, '2026-12-14');
  assert.equal(decoded.gameSelection, 'heatmap');
  assert.equal(decoded.hardMode, true);
  assert.equal(decoded.exactSeed, true);

  // 1-round exactSeed preserves the exact single-game seed without appending -r1
  const exactRounds = buildStaticChallengeRounds(decoded.seed, decoded.gameSelection, decoded.roundCount, decoded.exactSeed);
  assert.equal(exactRounds.length, 1);
  assert.equal(exactRounds[0].seed, '2026-12-14');

  // Non-exact multi-round challenges continue to salt per round
  const multiRounds = buildStaticChallengeRounds('seed-abc', 'heatmap', 3, false);
  assert.equal(multiRounds.length, 3);
  assert.equal(multiRounds[0].seed, 'seed-abc-r1');

  // Legacy tokens without hardMode / exactSeed decode cleanly with falsy flags
  const legacyToken = encodeStaticChallenge({
    v: 1,
    seed: 'legacy-seed',
    gameSelection: 'flagreveal',
    roundCount: 3,
    region: 'World',
    hostName: 'Eva',
    hostColor: '#0D9488',
    hostScore: 2400,
    hostMaxScore: 3000,
    hostRoundScores: [800, 800, 800],
  });
  const legacyDecoded = decodeStaticChallenge(legacyToken);
  assert.ok(legacyDecoded);
  assert.equal(legacyDecoded.hardMode, undefined);
  assert.equal(legacyDecoded.exactSeed, undefined);
});

test('Compact v3/v4 short links cut token length, stay backwards-compatible with v1/v2, support group chains (<=8) & exact Daily 5 playlists', () => {
  // Compact v3 challenge URL uses ?c= and stays well under legacy JSON length
  const shortChallengeUrl = buildStaticChallengeUrl({
    v: 3,
    seed: '2026-12-14',
    gameSelection: 'heatmap',
    roundCount: 1,
    region: 'World',
    exactSeed: true,
    hostName: 'Bram',
    hostColor: '#003082',
    hostScore: 910,
    hostMaxScore: 1000,
    hostRoundScores: [910],
  });
  assert.ok(shortChallengeUrl.startsWith('https://dailyglobe.nl/?c='));
  assert.ok(shortChallengeUrl.length < 110, `Expected compact URL < 110 chars, got ${shortChallengeUrl.length}`);

  const parsedShortRoute = parseRouteFromLocation('/', new URL(shortChallengeUrl).search);
  assert.equal(parsedShortRoute.section, 'friends');
  assert.ok(parsedShortRoute.staticChallengeToken);
  const decodedShort = decodeStaticChallenge(parsedShortRoute.staticChallengeToken!);
  assert.ok(decodedShort);
  assert.equal(decodedShort.gameSelection, 'heatmap');
  assert.equal(decodedShort.hostScore, 910);
  assert.equal(decodedShort.exactSeed, true);

  // Legacy raw v1 JSON token still decodes cleanly
  const rawLegacyV1 = Buffer.from(
    JSON.stringify({
      v: 1,
      s: '2026-12-14',
      g: 'borderroute',
      n: 1,
      r: 'Europe',
      h: 'Lotte',
      c: '#0D9488',
      sc: 860,
      mx: 1000,
    })
  ).toString('base64url');
  const decodedV1 = decodeStaticChallenge(rawLegacyV1);
  assert.ok(decodedV1);
  assert.equal(decodedV1.gameSelection, 'borderroute');
  assert.equal(decodedV1.hostName, 'Lotte');
  assert.equal(decodedV1.hostScore, 860);

  // Group chain append deduplicates by name, sorts descending, and caps at MAX_GROUP_CHAIN_ENTRIES (8)
  let chain = getChallengeEntries(decodedShort);
  for (let i = 1; i <= 10; i++) {
    chain = appendChallengeEntry(chain, {
      name: `Player${i}`,
      color: '#0D9488',
      score: 500 + i * 40,
      maxScore: 1000,
    });
  }
  // Updating an existing player replaces their entry instead of duplicating
  chain = appendChallengeEntry(chain, {
    name: 'player10',
    color: '#D97706',
    score: 995,
    maxScore: 1000,
  });
  assert.equal(chain.length, MAX_GROUP_CHAIN_ENTRIES);
  assert.equal(chain[0].score, 995);
  assert.equal(
    chain.filter((e) => e.name.toLowerCase() === 'player10').length,
    1
  );

  // Exact-seed Daily 5 playlist URL uses ?p= and keeps exact YYYY-MM-DD seed across all 5 games
  const daily5Ids = generateMiniDailyGames('2026-12-14');
  const daily5Url = buildCustomPlaylistUrl({
    v: 4,
    title: 'Mini Daily 5 · 2026-12-14',
    seed: '2026-12-14',
    games: daily5Ids,
    region: 'World',
    hardMode: false,
    exactSeed: true,
    hostName: 'Bram',
    hostColor: '#003082',
    hostScore: 4250,
    hostMaxScore: 5000,
    hostRoundScores: [900, 850, 800, 900, 800],
  });
  assert.ok(daily5Url.startsWith('https://dailyglobe.nl/?p='));
  const parsedPlRoute = parseRouteFromLocation('/', new URL(daily5Url).search);
  assert.equal(parsedPlRoute.section, 'friends');
  const decodedPl = decodeCustomPlaylist(parsedPlRoute.customPlaylistToken!);
  assert.ok(decodedPl);
  assert.equal(decodedPl.exactSeed, true);
  const daily5Rounds = buildCustomPlaylistRounds(decodedPl);
  assert.equal(daily5Rounds.length, 5);
  assert.ok(daily5Rounds.every((r) => r.seed === '2026-12-14'));
});

test('Rival summary aggregator computes accurate W-T-L records and average point margins', () => {
  const rivals = computeRivalSummaries([
    {
      id: '1',
      createdAt: 1000,
      kind: 'challenge',
      title: 'Heat Map',
      seed: 's1',
      selection: 'heatmap',
      roundCount: 1,
      region: 'World',
      hardMode: false,
      myScore: 900,
      myMaxScore: 1000,
      opponents: [{ name: 'Anouk', color: '#0D9488', score: 800 }],
      outcome: 'win',
      shareUrl: 'https://dailyglobe.nl/?c=1',
    },
    {
      id: '2',
      createdAt: 2000,
      kind: 'challenge',
      title: 'Border Route',
      seed: 's2',
      selection: 'borderroute',
      roundCount: 1,
      region: 'Europe',
      hardMode: false,
      myScore: 750,
      myMaxScore: 1000,
      opponents: [{ name: 'anouk', color: '#0D9488', score: 850 }],
      outcome: 'loss',
      shareUrl: 'https://dailyglobe.nl/?c=2',
    },
    {
      id: '3',
      createdAt: 3000,
      kind: 'challenge',
      title: 'Flag Reveal',
      seed: 's3',
      selection: 'flagreveal',
      roundCount: 1,
      region: 'World',
      hardMode: false,
      myScore: 800,
      myMaxScore: 1000,
      opponents: [{ name: 'Anouk', color: '#0D9488', score: 800 }],
      outcome: 'tie',
      shareUrl: 'https://dailyglobe.nl/?c=3',
    },
  ]);

  assert.equal(rivals.length, 1);
  assert.equal(rivals[0].name, 'Anouk');
  assert.equal(rivals[0].matches, 3);
  assert.equal(rivals[0].wins, 1);
  assert.equal(rivals[0].losses, 1);
  assert.equal(rivals[0].ties, 1);
  assert.equal(rivals[0].avgMargin, 0);
  assert.equal(rivals[0].lastRecord.title, 'Flag Reveal');
});

test('Unified 1,000-point daily scoring balances all 20 games while preserving Spoor-dle NS scoring and legacy records', () => {
  assert.equal(DAILY_GAME_MAX_SCORE, 1000);

  // All 19 non-Spoor-dle games have maxScore === 1000
  for (const g of GAMES_CATALOG) {
    if (g.id === 'spoordle') {
      assert.equal(g.maxScore, 6000);
    } else {
      assert.equal(g.maxScore, 1000, `Expected ${g.id} to have maxScore 1000, got ${g.maxScore}`);
    }
  }

  // Rebalanced 200-pt per round scoring formulas
  assert.equal(scorePinpointDistance(10, 'World'), 200);
  assert.ok(scorePinpointDistance(500, 'World') > 120 && scorePinpointDistance(500, 'World') < 185);
  assert.equal(scorePhysicalFeatureDistance(20, 'World', false), 200);
  assert.equal(scorePhysicalFeatureDistance(20, 'World', true), 180);
  assert.equal(scoreAntipodeDistance(50), 200);

  // GeoGrid awards 110 per cell and full 1000 for 9/9
  assert.equal(scoreGeoGrid(0), 0);
  assert.equal(scoreGeoGrid(5), 550);
  assert.equal(scoreGeoGrid(8), 880);
  assert.equal(scoreGeoGrid(9), 1000);

  // Daily score normalization equalizes Spoor-dle and legacy records onto 0..1000
  assert.equal(normalizeDailyScore(4800, 6000), 800);
  assert.equal(normalizeDailyScore(4500, 5000), 900);
  assert.equal(normalizeDailyScore(900, 900), 1000);
  assert.equal(normalizeDailyScore(850, 1000), 850);

  // Stored game normalization migrates legacy non-Spoor-dle records but preserves authentic Spoor-dle NS points
  assert.deepEqual(normalizeStoredGameScore('pinpointer', 4500, 5000), { score: 900, maxScore: 1000 });
  assert.deepEqual(normalizeStoredGameScore('geogrid', 900, 900), { score: 1000, maxScore: 1000 });
  assert.deepEqual(normalizeStoredGameScore('spoordle', 4800, 5750), { score: 4800, maxScore: 5750 });

  // Gauntlet / Mini Daily 5 share card equalizes mixed game scales to 1,000 pts per game
  const card = buildGauntletShareCard(
    '2026-12-15',
    [
      { gameId: 'spoordle', name: 'Spoor-dle', score: 4800, maxScore: 6000 },
      { gameId: 'pinpointer', name: 'Map Pinpointer', score: 4500, maxScore: 5000 },
      { gameId: 'geogrid', name: 'GeoGrid', score: 900, maxScore: 900 },
      { gameId: 'heatmap', name: 'Heat Map', score: 850, maxScore: 1000 },
      { gameId: 'flagreveal', name: 'Flag Reveal', score: 700, maxScore: 1000 },
    ],
    'Mini Daily 5'
  );
  const lines = card.split('\n');
  assert.equal(lines[1], 'Total: 4250 / 5000');
  assert.ok(lines[2].endsWith('Spoor-dle: 800'));
  assert.ok(lines[3].endsWith('Map Pinpointer: 900'));
  assert.ok(lines[4].endsWith('GeoGrid: 1000'));

  // computeGlobalStats normalizes legacy pinpointer scores to /1000 while preserving Spoor-dle NS bests
  const legacyStats = computeGlobalStats(
    {
      '2026-12-10': {
        spoordle: { gameId: 'spoordle', date: '2026-12-10', status: 'completed', score: 4800, maxScore: 5500 },
        pinpointer: { gameId: 'pinpointer', date: '2026-12-10', status: 'completed', score: 4500, maxScore: 5000 },
      },
    },
    '2026-12-10'
  );
  const spRow = legacyStats.perGame.find((r) => r.gameId === 'spoordle')!;
  const ppRow = legacyStats.perGame.find((r) => r.gameId === 'pinpointer')!;
  assert.equal(spRow.bestScore, 4800);
  assert.equal(ppRow.bestScore, 900);
  assert.equal(ppRow.maxScore, 1000);

  // Round score emoji works on both 1000-pt and 200-pt rounds
  assert.equal(getRoundScoreEmoji(185, false, 200), '🎯');
  assert.equal(getRoundScoreEmoji(140, false, 200), '🟩');
  assert.equal(getRoundScoreEmoji(140, true, 200), '🟦');
  assert.equal(getRoundScoreEmoji(40, false, 200), '🟥');

  // Bilingual continent helper translates Dutch & English cleanly
  assert.equal(formatContinent('Europe', 'nl'), 'Europa');
  assert.equal(formatContinent('North America', 'nl'), 'Noord-Amerika');
  assert.equal(formatContinent('Asia', 'en'), 'Asia');
});

test('Dutch localization eliminates English leakage across game info, ranks, badges, and UI strings', () => {
  assert.equal(EXPLORER_RANKS[0].titleNl, 'Leerling-cartograaf');
  assert.equal(UI_TEXT.nl.dailyGauntlet, 'Dagmarathon');
  assert.equal(UI_TEXT.nl.miniDaily, 'Mini Daily 5');

  // Verify no leftover English "Hard Mode", "Par 6", or literal "nieuwe zaden" in Dutch UI/catalog strings
  for (const [key, val] of Object.entries(UI_TEXT.nl)) {
    if (typeof val === 'string') {
      assert.ok(!/\bHard Mode\b/i.test(val), `Unexpected "Hard Mode" in UI_TEXT.nl.${key}: ${val}`);
      assert.ok(!/nieuwe zaden/i.test(val), `Unexpected "nieuwe zaden" in UI_TEXT.nl.${key}: ${val}`);
    }
  }
  for (const game of GAMES_CATALOG) {
    assert.ok(!/\bHard Mode\b/i.test(game.rulesNl), `Unexpected "Hard Mode" in ${game.id}.rulesNl`);
    assert.ok(!/\bPar\s+\d/i.test(game.formatNl), `Unexpected "Par" in ${game.id}.formatNl: ${game.formatNl}`);
  }

  // Verify Dutch badge descriptions contain no "Hard Mode" or "Multi-Game" anglicisms
  const summary = evaluateProgression({
    dailyProgress: {},
    stats: computeGlobalStats({}, '2026-12-16'),
    passport: {},
    meta: { hardModeClears: 0, hardModeGameIds: [], seenBadgeIds: [], highestSeenRank: 1, playlistsCompleted: 0 },
    todayStr: '2026-12-16',
  });
  for (const badge of summary.badges) {
    assert.ok(!/\bHard Mode\b/i.test(badge.titleNl), `Unexpected "Hard Mode" in badge.titleNl: ${badge.titleNl}`);
    assert.ok(!/\bHard Mode\b/i.test(badge.descNl), `Unexpected "Hard Mode" in badge.descNl: ${badge.descNl}`);
    assert.ok(!/\bMulti-Game\b/i.test(badge.titleNl), `Unexpected "Multi-Game" in badge.titleNl: ${badge.titleNl}`);
  }
});

test('Progress transfer supports DG1 codes (with wrapped whitespace) and JSON export/import, merges best scores, and rejects invalid payloads', () => {
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const createMemoryStorage = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear() {
        map.clear();
      },
      getItem(k: string) {
        return map.has(k) ? map.get(k)! : null;
      },
      key(i: number) {
        return Array.from(map.keys())[i] ?? null;
      },
      removeItem(k: string) {
        map.delete(k);
      },
      setItem(k: string, v: string) {
        map.set(k, String(v));
      },
    };
  };

  try {
    // Device A: save profile, prefs, daily progress, and typing bests
    const storeA = createMemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = storeA;

    saveProfile({ userId: 'u_device_a', displayName: 'Sanne', avatarColor: '#0D9488' });
    savePrefs({
      lang: 'nl',
      colorblind: false,
      soundEnabled: true,
      reminderEnabled: false,
      theme: 'light',
      hardMode: true,
    });
    saveDailyResult({
      gameId: 'heatmap',
      date: '2026-12-15',
      status: 'completed',
      score: 920,
      maxScore: 1000,
      hardMode: true,
    });
    saveDailyResult({
      gameId: 'spoordle',
      date: '2026-12-15',
      status: 'completed',
      score: 4850,
      maxScore: 6000,
    });
    storeA.setItem(
      'dailyglobe_typing_bests_v1',
      JSON.stringify({ 'flags:Europe': { bestFound: 44, total: 46, bestElapsedMs: 112000 } })
    );

    const dgCode = exportRecoveryCode();
    const jsonExport = exportProgressJson();
    assert.ok(dgCode.startsWith('DG1.'));
    assert.ok(JSON.parse(jsonExport).format === 'dailyglobe-progress-v1');
    assert.ok(typeof loadBackupMeta().lastExportedAt === 'number');

    // Device B: already has a lower score for heatmap (700) and a higher score for spoordle (5100)
    const storeB = createMemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = storeB;
    saveDailyResult({
      gameId: 'heatmap',
      date: '2026-12-15',
      status: 'completed',
      score: 700,
      maxScore: 1000,
    });
    saveDailyResult({
      gameId: 'spoordle',
      date: '2026-12-15',
      status: 'completed',
      score: 5100,
      maxScore: 6000,
    });

    // Import wrapped DG1 code with line breaks & spaces
    const wrappedCode = `${dgCode.slice(0, 24)}\n  ${dgCode.slice(24, 60)}\r\n${dgCode.slice(60)}`;
    const codeResult = importRecoveryCode(wrappedCode);
    assert.equal(codeResult.ok, true);
    assert.equal(codeResult.daysImported, 1);
    assert.equal(codeResult.gamesImported, 2);
    assert.equal(codeResult.profile?.displayName, 'Sanne');
    assert.equal(codeResult.prefs?.lang, 'nl');
    assert.equal(codeResult.prefs?.hardMode, true);

    // Merged progress keeps higher score per game (920 heatmap from A, 5100 spoordle from B)
    const mergedB = loadDailyProgress();
    assert.equal(mergedB['2026-12-15'].heatmap.score, 920);
    assert.equal(mergedB['2026-12-15'].spoordle.score, 5100);
    const typingB = JSON.parse(storeB.getItem('dailyglobe_typing_bests_v1') || '{}');
    assert.equal(typingB['flags:Europe'].bestFound, 44);
    assert.ok(typeof loadBackupMeta().lastImportedAt === 'number');

    // Device C: import raw JSON export directly
    const storeC = createMemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = storeC;
    const jsonResult = importRecoveryCode(jsonExport);
    assert.equal(jsonResult.ok, true);
    assert.equal(jsonResult.gamesImported, 2);
    assert.equal(loadDailyProgress()['2026-12-15'].heatmap.score, 920);

    // Invalid & prototype-polluting payloads are rejected or sanitized safely
    assert.equal(importRecoveryCode('').ok, false);
    assert.equal(importRecoveryCode('DG1.not-valid-base64!!!').ok, false);
    assert.equal(importRecoveryCode('{"v":99,"dailyProgress":{}}').ok, false);
    const protoRes = importRecoveryCode(
      '{"v":1,"dailyProgress":{"__proto__":{"heatmap":{"score":999}},"2026-12-16":{"not_a_game":{"score":500}}}}'
    );
    assert.equal(protoRes.ok, true);
    assert.equal(protoRes.daysImported, 0);
    assert.equal(protoRes.gamesImported, 0);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
    }
  }
});
