import {
  COUNTRIES,
  COUNTRY_BY_ISO2,
  CountryData,
  WORLD_CITIES,
  CityTarget,
} from '../data/countries';
import { FLAG_COUNTRY_ISO2S } from '../data/flags';
import {
  BearingResult,
  compassBearing,
  createSeededRng,
  haversineKm,
  pickSeeded,
  proximityPercent,
  shuffleSeeded,
} from './geoMath';
import { GameId } from '../data/i18n';
import {
  BONUS_SCORE,
  DAILY_ROUNDS,
  RouteItem,
  calculateTimeScore,
  checkTransferGuess,
  generateSpoordleRoutes,
} from './spoordleLogic';

export type RegionFilter = 'World' | 'Europe' | 'Netherlands';

// ---------------------------------------------------------------------------
// 1. SPOOR-DLE ENGINE (AUTHENTIC ORIGINAL SPOOR-DLE RULES & 2,500 NS ROUTES)
// ---------------------------------------------------------------------------

export function scoreSpoordleTime(
  guessMinutes: number,
  actualMinutes: number,
  hintUsed = false
): number {
  return calculateTimeScore(guessMinutes, actualMinutes, hintUsed).timeScore;
}

export function scoreSpoordleTransfer(
  guessedStationName: string | null,
  validTransfers: readonly string[]
): number {
  if (!guessedStationName || validTransfers.length === 0) return 0;
  return checkTransferGuess(guessedStationName, validTransfers) ? BONUS_SCORE : 0;
}

export function generateSpoordleRounds(seed: string, count = DAILY_ROUNDS): RouteItem[] {
  return generateSpoordleRoutes(seed, count);
}


// ---------------------------------------------------------------------------
// 2. BORDER ROUTE (TRAVLE-STYLE) BFS ENGINE
// ---------------------------------------------------------------------------

export function findShortestBorderPath(startIso2: string, endIso2: string): string[] | null {
  if (startIso2 === endIso2) return [startIso2];
  if (!COUNTRY_BY_ISO2.has(startIso2) || !COUNTRY_BY_ISO2.has(endIso2)) return null;

  const visited = new Set<string>([startIso2]);
  const queue: string[][] = [[startIso2]];

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    const country = COUNTRY_BY_ISO2.get(current);
    if (!country) continue;

    for (const neighbor of country.borders) {
      if (neighbor === endIso2) {
        return [...path, neighbor];
      }
      if (!visited.has(neighbor) && COUNTRY_BY_ISO2.has(neighbor)) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }
  return null;
}

export function isBorderRouteComplete(
  startIso2: string,
  endIso2: string,
  guessedIso2s: readonly string[]
): boolean {
  const allowed = new Set<string>([startIso2, endIso2, ...guessedIso2s]);
  const visited = new Set<string>([startIso2]);
  const queue: string[] = [startIso2];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === endIso2) return true;
    const node = COUNTRY_BY_ISO2.get(curr);
    if (!node) continue;
    for (const n of node.borders) {
      if (allowed.has(n) && !visited.has(n)) {
        visited.add(n);
        queue.push(n);
      }
    }
  }
  return false;
}

export function getConnectedComponentFromEndpoints(
  startIso2: string,
  endIso2: string,
  guessedIso2s: readonly string[]
): Set<string> {
  const allowed = new Set<string>([startIso2, endIso2, ...guessedIso2s]);
  const reached = new Set<string>();

  for (const root of [startIso2, endIso2]) {
    const q = [root];
    reached.add(root);
    while (q.length > 0) {
      const curr = q.shift()!;
      const node = COUNTRY_BY_ISO2.get(curr);
      if (!node) continue;
      for (const n of node.borders) {
        if (allowed.has(n) && !reached.has(n)) {
          reached.add(n);
          q.push(n);
        }
      }
    }
  }
  return reached;
}

export interface BorderRoutePuzzle {
  startIso2: string;
  endIso2: string;
  optimalPath: string[]; // includes start & end
  optimalSteps: number; // number of intermediate countries needed
  maxGuesses: number;
}

export function generateBorderRoutePuzzle(
  seed: string,
  region: RegionFilter = 'World'
): BorderRoutePuzzle {
  const rng = createSeededRng(`borderroute:${seed}:${region}`);
  const pool = COUNTRIES.filter((c) => {
    if (c.borders.length === 0) return false;
    if (region === 'Europe') return c.continent === 'Europe';
    return true;
  });

  for (let i = 0; i < 400; i++) {
    const a = pickSeeded(pool, rng);
    const b = pickSeeded(pool, rng);
    if (a.iso2 === b.iso2) continue;
    const path = findShortestBorderPath(a.iso2, b.iso2);
    if (!path) continue;
    const steps = path.length - 2; // intermediate countries
    if (steps >= 2 && steps <= 5) {
      return {
        startIso2: a.iso2,
        endIso2: b.iso2,
        optimalPath: path,
        optimalSteps: steps,
        maxGuesses: steps + 4,
      };
    }
  }

  // Deterministic fallback guaranteed valid (Netherlands -> Italy via DE, CH)
  const fallback = findShortestBorderPath('NL', 'IT') ?? ['NL', 'DE', 'CH', 'IT'];
  return {
    startIso2: 'NL',
    endIso2: 'IT',
    optimalPath: fallback,
    optimalSteps: fallback.length - 2,
    maxGuesses: fallback.length + 2,
  };
}

// ---------------------------------------------------------------------------
// 3. GEOGRID 3x3 ENGINE (GUARANTEED SOLVABLE CELLS)
// ---------------------------------------------------------------------------

export interface GridCriterion {
  id: string;
  labelEn: string;
  labelNl: string;
  axis: 'row' | 'col' | 'both';
  matches: (c: CountryData) => boolean;
}

export const GEOGRID_CRITERIA: readonly GridCriterion[] = [
  { id: 'europe', labelEn: 'In Europe', labelNl: 'In Europa', axis: 'row', matches: (c) => c.continent === 'Europe' },
  { id: 'asia', labelEn: 'In Asia', labelNl: 'In Azië', axis: 'row', matches: (c) => c.continent === 'Asia' },
  { id: 'africa', labelEn: 'In Africa', labelNl: 'In Afrika', axis: 'row', matches: (c) => c.continent === 'Africa' },
  { id: 'americas', labelEn: 'In the Americas', labelNl: 'In Amerika', axis: 'row', matches: (c) => c.continent === 'North America' || c.continent === 'South America' },
  { id: 'pop_gt_30', labelEn: 'Population > 30M', labelNl: 'Inwoners > 30 mln', axis: 'both', matches: (c) => c.populationM > 30 },
  { id: 'pop_lt_20', labelEn: 'Population < 20M', labelNl: 'Inwoners < 20 mln', axis: 'both', matches: (c) => c.populationM < 20 },
  { id: 'landlocked', labelEn: 'Landlocked', labelNl: 'Binnenland (geen zee)', axis: 'col', matches: (c) => c.landlocked },
  { id: 'coastal', labelEn: 'Has Coastline', labelNl: 'Heeft kustlijn', axis: 'col', matches: (c) => !c.landlocked },
  { id: 'island', labelEn: 'Island Nation', labelNl: 'Eilandstaat', axis: 'col', matches: (c) => c.island },
  { id: 'euro', labelEn: 'Uses the Euro', labelNl: 'Gebruikt de Euro', axis: 'col', matches: (c) => c.currencyCode === 'EUR' },
  { id: 'spanish', labelEn: 'Spanish Speaking', labelNl: 'Spaanstalig', axis: 'col', matches: (c) => c.languages.includes('Spanish') },
  { id: 'french', labelEn: 'French Speaking', labelNl: 'Franstalig', axis: 'col', matches: (c) => c.languages.includes('French') },
  { id: 'english', labelEn: 'English Speaking', labelNl: 'Engelstalig', axis: 'col', matches: (c) => c.languages.includes('English') },
  { id: 'arabic', labelEn: 'Arabic Speaking', labelNl: 'Arabisch sprekend', axis: 'col', matches: (c) => c.languages.includes('Arabic') },
  { id: 'starts_af', labelEn: 'Starts with A–F', labelNl: 'Begint met A–F', axis: 'col', matches: (c) => /^[A-F]/i.test(c.nameEn) },
  { id: 'starts_gm', labelEn: 'Starts with G–M', labelNl: 'Begint met G–M', axis: 'col', matches: (c) => /^[G-M]/i.test(c.nameEn) },
  { id: 'starts_nz', labelEn: 'Starts with N–Z', labelNl: 'Begint met N–Z', axis: 'col', matches: (c) => /^[N-Z]/i.test(c.nameEn) },
  { id: 'borders_4', labelEn: '4+ Land Borders', labelNl: '4+ buurlanden', axis: 'col', matches: (c) => c.borders.length >= 4 },
  { id: 'north_hem', labelEn: 'Northern Hemisphere', labelNl: 'Noordelijk halfrond', axis: 'both', matches: (c) => c.lat > 0 },
  { id: 'south_hem', labelEn: 'Southern Hemisphere', labelNl: 'Zuidelijk halfrond', axis: 'both', matches: (c) => c.lat < 0 },
];

export interface GeoGridPuzzle {
  rows: [GridCriterion, GridCriterion, GridCriterion];
  cols: [GridCriterion, GridCriterion, GridCriterion];
  validCounts: number[][]; // 3x3 count of valid countries per cell
}

export function getValidCountriesForCell(row: GridCriterion, col: GridCriterion): CountryData[] {
  return COUNTRIES.filter((c) => row.matches(c) && col.matches(c));
}

export function generateGeoGridPuzzle(seed: string): GeoGridPuzzle {
  const rng = createSeededRng(`geogrid:${seed}`);
  const rowPool = GEOGRID_CRITERIA.filter((c) => c.axis === 'row' || c.axis === 'both');
  const colPool = GEOGRID_CRITERIA.filter((c) => c.axis === 'col' || c.axis === 'both');

  for (let attempt = 0; attempt < 600; attempt++) {
    const rPick = shuffleSeeded(rowPool, rng).slice(0, 3);
    const usedIds = new Set(rPick.map((r) => r.id));
    const cPick = shuffleSeeded(
      colPool.filter((c) => !usedIds.has(c.id)),
      rng
    ).slice(0, 3);

    if (cPick.length < 3) continue;

    const counts: number[][] = [];
    let allValid = true;
    const unionCountries = new Set<string>();

    for (let r = 0; r < 3; r++) {
      const rowCounts: number[] = [];
      for (let c = 0; c < 3; c++) {
        const matches = getValidCountriesForCell(rPick[r], cPick[c]);
        if (matches.length < 2) {
          allValid = false;
          break;
        }
        matches.forEach((m) => unionCountries.add(m.iso2));
        rowCounts.push(matches.length);
      }
      if (!allValid) break;
      counts.push(rowCounts);
    }

    if (allValid && unionCountries.size >= 9) {
      return {
        rows: [rPick[0], rPick[1], rPick[2]],
        cols: [cPick[0], cPick[1], cPick[2]],
        validCounts: counts,
      };
    }
  }

  // Deterministic guaranteed-solvable fallback
  const byId = (id: string) => GEOGRID_CRITERIA.find((c) => c.id === id)!;
  const rows: [GridCriterion, GridCriterion, GridCriterion] = [
    byId('europe'),
    byId('asia'),
    byId('africa'),
  ];
  const cols: [GridCriterion, GridCriterion, GridCriterion] = [
    byId('landlocked'),
    byId('pop_gt_30'),
    byId('starts_af'),
  ];
  return {
    rows,
    cols,
    validCounts: rows.map((r) => cols.map((c) => getValidCountriesForCell(r, c).length)),
  };
}

// ---------------------------------------------------------------------------
// 4. SILHOUETTE, HEAT MAP, FLAG REVEAL, PINPOINTER, CAPITAL DEDUCTION
// ---------------------------------------------------------------------------

export function pickCountryForGame(
  game: 'silhouette' | 'heatmap' | 'flagreveal' | 'capitaldeduction',
  seed: string,
  region: RegionFilter = 'World'
): CountryData {
  const rng = createSeededRng(`${game}:${seed}:${region}`);
  let pool = COUNTRIES.filter((c) => {
    if (region === 'Europe') return c.continent === 'Europe';
    return true;
  });

  if (game === 'flagreveal') {
    const flagSet = new Set(FLAG_COUNTRY_ISO2S);
    const flagged = pool.filter((c) => flagSet.has(c.iso2));
    if (flagged.length > 0) pool = flagged;
  }

  return pickSeeded(pool, rng);
}

export function generatePinpointerCities(
  seed: string,
  count = 5,
  region: RegionFilter = 'World'
): CityTarget[] {
  const rng = createSeededRng(`pinpointer:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? WORLD_CITIES.filter((c) => c.region === 'Europe')
      : WORLD_CITIES;
  return shuffleSeeded(pool, rng).slice(0, count);
}

export function scorePinpointDistance(distanceKm: number, region: RegionFilter = 'World'): number {
  const scale = region === 'Europe' ? 650 : 2200;
  if (distanceKm <= 25) return 1000;
  return Math.max(0, Math.round(1000 * Math.exp(-(distanceKm - 25) / scale)));
}

export interface CountryGuessFeedback {
  guess: CountryData;
  isCorrect: boolean;
  distanceKm: number;
  bearing: BearingResult;
  proximity: number;
}

export function evaluateCountryGuess(
  guess: CountryData,
  target: CountryData
): CountryGuessFeedback {
  const isCorrect = guess.iso2 === target.iso2;
  const distanceKm = isCorrect ? 0 : haversineKm(guess.lat, guess.lon, target.lat, target.lon);
  const bearing = compassBearing(guess.lat, guess.lon, target.lat, target.lon);
  const proximity = isCorrect ? 100 : proximityPercent(distanceKm);
  return { guess, isCorrect, distanceKm, bearing, proximity };
}

export interface CapitalDeductionFeedback {
  guess: CountryData;
  isCorrect: boolean;
  continentMatch: boolean;
  capitalInitialMatch: boolean;
  currencyMatch: boolean;
  languageMatch: 'exact' | 'partial' | 'none';
  populationCompare: 'equal' | 'higher' | 'lower';
  distanceKm: number;
  bearing: BearingResult;
}

export function evaluateCapitalDeduction(
  guess: CountryData,
  target: CountryData
): CapitalDeductionFeedback {
  const isCorrect = guess.iso2 === target.iso2;
  const sharedLangs = guess.languages.filter((l) => target.languages.includes(l));
  const languageMatch: 'exact' | 'partial' | 'none' =
    sharedLangs.length === 0
      ? 'none'
      : sharedLangs.length === target.languages.length &&
          guess.languages.length === target.languages.length
        ? 'exact'
        : 'partial';

  const popDiffRatio = Math.abs(guess.populationM - target.populationM) / Math.max(target.populationM, 0.1);
  const populationCompare: 'equal' | 'higher' | 'lower' =
    isCorrect || popDiffRatio < 0.08
      ? 'equal'
      : target.populationM > guess.populationM
        ? 'higher'
        : 'lower';

  return {
    guess,
    isCorrect,
    continentMatch: guess.continent === target.continent,
    capitalInitialMatch: guess.capitalEn[0].toUpperCase() === target.capitalEn[0].toUpperCase(),
    currencyMatch: guess.currencyCode === target.currencyCode,
    languageMatch,
    populationCompare,
    distanceKm: isCorrect ? 0 : haversineKm(guess.lat, guess.lon, target.lat, target.lon),
    bearing: compassBearing(guess.lat, guess.lon, target.lat, target.lon),
  };
}

// Heat Map color interpolation (Standard & Colorblind-Safe Okabe-Ito)
export function getHeatMapColor(
  distanceKm: number,
  isTarget: boolean,
  colorblind: boolean
): { fill: string; labelEn: string; labelNl: string } {
  if (isTarget) {
    return {
      fill: colorblind ? '#0072B2' : '#0D9488',
      labelEn: 'Found',
      labelNl: 'Gevonden',
    };
  }
  if (distanceKm < 1200) {
    return {
      fill: colorblind ? '#D55E00' : '#B91C1C',
      labelEn: 'Scorching',
      labelNl: 'Bloedheet',
    };
  }
  if (distanceKm < 2800) {
    return {
      fill: colorblind ? '#E69F00' : '#EA580C',
      labelEn: 'Hot',
      labelNl: 'Warm',
    };
  }
  if (distanceKm < 5500) {
    return {
      fill: colorblind ? '#F0E442' : '#F59E0B',
      labelEn: 'Warm',
      labelNl: 'Lauw',
    };
  }
  if (distanceKm < 9000) {
    return {
      fill: colorblind ? '#56B4E9' : '#FCD34D',
      labelEn: 'Cool',
      labelNl: 'Koel',
    };
  }
  return {
    fill: colorblind ? '#CBD5E1' : '#E2E8F0',
    labelEn: 'Cold',
    labelNl: 'Koud',
  };
}

// ---------------------------------------------------------------------------
// 5. DAILY PAYLOAD BUNDLE & EMOJI SHARE CARDS
// ---------------------------------------------------------------------------

export interface DailyBundlePayload {
  date: string;
  spoordle: RouteItem[];
  silhouetteIso2: string;
  heatmapIso2: string;
  borderroute: BorderRoutePuzzle;
  flagrevealIso2: string;
  pinpointer: CityTarget[];
  geogridSeed: string;
  capitaldeductionIso2: string;
}

export function buildDailyBundle(dateStr: string): DailyBundlePayload {
  return {
    date: dateStr,
    spoordle: generateSpoordleRounds(dateStr, DAILY_ROUNDS),
    silhouetteIso2: pickCountryForGame('silhouette', dateStr).iso2,
    heatmapIso2: pickCountryForGame('heatmap', dateStr).iso2,
    borderroute: generateBorderRoutePuzzle(dateStr),
    flagrevealIso2: pickCountryForGame('flagreveal', dateStr).iso2,
    pinpointer: generatePinpointerCities(dateStr, 5),
    geogridSeed: dateStr,
    capitaldeductionIso2: pickCountryForGame('capitaldeduction', dateStr).iso2,
  };
}

export function buildEmojiShareCard(params: {
  gameName: string;
  dateLabel: string;
  score: number;
  maxScore: number;
  rows: string[];
}): string {
  return [
    `Atlas & Spoor — ${params.gameName} (${params.dateLabel})`,
    `Score: ${params.score} / ${params.maxScore}`,
    ...params.rows,
  ].join('\n');
}

export function buildGauntletShareCard(
  dateLabel: string,
  results: Array<{ gameId: GameId; name: string; score: number; maxScore: number }>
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
    `Atlas & Spoor — Daily Gauntlet (${dateLabel})`,
    `Total: ${total} / ${max}`,
    ...lines,
  ].join('\n');
}
