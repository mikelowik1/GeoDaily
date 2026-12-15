import {
  COUNTRIES,
  COUNTRY_BY_ISO2,
  CountryData,
  WORLD_CITIES,
  CityTarget,
  getCountryAreaKm2,
} from '../data/countries';
import { DUTCH_STATIONS, DutchStation } from '../data/dutchStations';
import { NL_WATER_FEATURES, NlWaterFeature } from '../data/nlWaterData';
import { DutchCityTarget, NL_PROVINCE_CITIES } from '../data/nlProvincesData';
import { generateLandmarkRounds } from '../data/worldLandmarksData';
import { FLAG_COUNTRY_ISO2S } from '../data/flags';
import {
  BearingResult,
  compassBearing,
  createSeededRng,
  haversineKm,
  pickSeeded,
  pickWeightedSeeded,
  proximityPercent,
  shuffleSeeded,
  shuffleWeightedSeeded,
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
import {
  generateAntipodeRounds,
  generatePhysicalAtlasRounds,
} from './realGeoLogic';
import {
  DAILY_GAME_MAX_SCORE,
  RegionFilter,
  buildGauntletShareCard,
  generateMiniDailyGames,
  normalizeDailyScore,
  normalizeStoredGameScore,
} from './hubHelpers';

export type { RegionFilter };
export {
  DAILY_GAME_MAX_SCORE,
  buildGauntletShareCard,
  generateMiniDailyGames,
  normalizeDailyScore,
  normalizeStoredGameScore,
};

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
    const a = pickWeightedSeeded(pool, getCountrySelectionWeight, rng);
    const b = pickWeightedSeeded(pool, getCountrySelectionWeight, rng);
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
  matches: (c: CountryData, lang?: 'nl' | 'en') => boolean;
}

function normalizedFirstChar(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .charAt(0)
    .toUpperCase();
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
  {
    id: 'starts_af',
    labelEn: 'Starts with A–F',
    labelNl: 'Begint met A–F',
    axis: 'col',
    matches: (c, lang = 'en') => /^[A-F]$/.test(normalizedFirstChar(lang === 'nl' ? c.nameNl : c.nameEn)),
  },
  {
    id: 'starts_gm',
    labelEn: 'Starts with G–M',
    labelNl: 'Begint met G–M',
    axis: 'col',
    matches: (c, lang = 'en') => /^[G-M]$/.test(normalizedFirstChar(lang === 'nl' ? c.nameNl : c.nameEn)),
  },
  {
    id: 'starts_nz',
    labelEn: 'Starts with N–Z',
    labelNl: 'Begint met N–Z',
    axis: 'col',
    matches: (c, lang = 'en') => /^[N-Z]$/.test(normalizedFirstChar(lang === 'nl' ? c.nameNl : c.nameEn)),
  },
  { id: 'borders_4', labelEn: '4+ Land Borders', labelNl: '4+ buurlanden', axis: 'col', matches: (c) => c.borders.length >= 4 },
  { id: 'north_hem', labelEn: 'Northern Hemisphere', labelNl: 'Noordelijk halfrond', axis: 'both', matches: (c) => c.lat > 0 },
  { id: 'south_hem', labelEn: 'Southern Hemisphere', labelNl: 'Zuidelijk halfrond', axis: 'both', matches: (c) => c.lat < 0 },
];

export interface GeoGridPuzzle {
  rows: [GridCriterion, GridCriterion, GridCriterion];
  cols: [GridCriterion, GridCriterion, GridCriterion];
  validCounts: number[][]; // 3x3 count of valid countries per cell
}

export function getValidCountriesForCell(
  row: GridCriterion,
  col: GridCriterion,
  lang: 'nl' | 'en' = 'en'
): CountryData[] {
  return COUNTRIES.filter((c) => row.matches(c, lang) && col.matches(c, lang));
}

export function generateGeoGridPuzzle(seed: string, lang: 'nl' | 'en' = 'en'): GeoGridPuzzle {
  const rng = createSeededRng(`geogrid:${seed}`);
  const rowPool = GEOGRID_CRITERIA.filter((c) => c.axis === 'row' || c.axis === 'both');
  const colPool = GEOGRID_CRITERIA.filter((c) => c.axis === 'col' || c.axis === 'both');

  for (let attempt = 0; attempt < 600; attempt++) {
    const minPerCell = attempt < 420 ? 3 : 2;
    const rPick = shuffleSeeded(rowPool, rng).slice(0, 3);
    const usedIds = new Set(rPick.map((r) => r.id));
    const cPick = shuffleSeeded(
      colPool.filter((c) => !usedIds.has(c.id)),
      rng
    ).slice(0, 3);

    if (cPick.length < 3) continue;

    const counts: number[][] = [];
    let allValid = true;
    const unionEn = new Set<string>();
    const unionNl = new Set<string>();

    for (let r = 0; r < 3; r++) {
      const rowCounts: number[] = [];
      for (let c = 0; c < 3; c++) {
        const matchesEn = getValidCountriesForCell(rPick[r], cPick[c], 'en');
        const matchesNl = getValidCountriesForCell(rPick[r], cPick[c], 'nl');
        const matches = lang === 'nl' ? matchesNl : matchesEn;
        if (matchesEn.length < minPerCell || matchesNl.length < minPerCell) {
          allValid = false;
          break;
        }
        matchesEn.forEach((m) => unionEn.add(m.iso2));
        matchesNl.forEach((m) => unionNl.add(m.iso2));
        rowCounts.push(matches.length);
      }
      if (!allValid) break;
      counts.push(rowCounts);
    }

    if (allValid && unionEn.size >= 9 && unionNl.size >= 9) {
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
    validCounts: rows.map((r) => cols.map((c) => getValidCountriesForCell(r, c, lang).length)),
  };
}

export function scoreGeoGrid(filledCount: number): number {
  const clamped = Math.max(0, Math.min(9, Math.round(filledCount)));
  return clamped === 9 ? 1000 : clamped * 110;
}

// ---------------------------------------------------------------------------
// 4. SILHOUETTE, HEAT MAP, FLAG REVEAL, PINPOINTER, CAPITAL DEDUCTION
// ---------------------------------------------------------------------------

/**
 * Relative draw weight for country-based games.
 * Keeps all 197 sovereign countries eligible while making tiny island nations
 * and microstates show up less frequently than larger, more populous nations.
 */
export function getCountrySelectionWeight(country: CountryData): number {
  const area = getCountryAreaKm2(country.iso2);
  const pop = country.populationM;

  if (area < 1000 && pop < 0.35) {
    return country.island ? 0.14 : 0.2;
  }

  if (country.island && area < 15000 && pop < 1.5) {
    return 0.3;
  }

  if (area < 5000 && pop < 1.0) {
    return 0.45;
  }

  return 1.0;
}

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

  return pickWeightedSeeded(pool, getCountrySelectionWeight, rng);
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
  if (distanceKm <= 25) return 200;
  return Math.max(0, Math.round(200 * Math.exp(-(distanceKm - 25) / scale)));
}

export interface CountryGuessFeedback {
  guess: CountryData;
  isCorrect: boolean;
  isNeighbor: boolean;
  distanceKm: number;
  bearing: BearingResult;
  proximity: number;
}

export function evaluateCountryGuess(
  guess: CountryData,
  target: CountryData
): CountryGuessFeedback {
  const isCorrect = guess.iso2 === target.iso2;
  const isNeighbor =
    !isCorrect &&
    (target.borders.includes(guess.iso2) || guess.borders.includes(target.iso2));
  const distanceKm = isCorrect ? 0 : haversineKm(guess.lat, guess.lon, target.lat, target.lon);
  const bearing = compassBearing(guess.lat, guess.lon, target.lat, target.lon);
  const proximity = isCorrect ? 100 : proximityPercent(distanceKm);
  return { guess, isCorrect, isNeighbor, distanceKm, bearing, proximity };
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
  target: CountryData,
  lang: 'nl' | 'en' = 'en'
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

  const popDiffRatio =
    Math.abs(guess.populationM - target.populationM) / Math.max(target.populationM, 0.0001);
  const populationCompare: 'equal' | 'higher' | 'lower' =
    isCorrect || popDiffRatio < 0.08
      ? 'equal'
      : target.populationM > guess.populationM
        ? 'higher'
        : 'lower';

  const guessCapInitial = normalizedFirstChar(lang === 'nl' ? guess.capitalNl : guess.capitalEn);
  const targetCapInitial = normalizedFirstChar(lang === 'nl' ? target.capitalNl : target.capitalEn);

  return {
    guess,
    isCorrect,
    continentMatch: guess.continent === target.continent,
    capitalInitialMatch: guessCapInitial === targetCapInitial,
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
  colorblind: boolean,
  isNeighbor = false
): { fill: string; labelEn: string; labelNl: string } {
  if (isTarget) {
    return {
      fill: colorblind ? '#0072B2' : '#0D9488',
      labelEn: 'Found',
      labelNl: 'Gevonden',
    };
  }
  if (isNeighbor) {
    return {
      fill: colorblind ? '#9A3412' : '#7F1D1D',
      labelEn: 'Neighbouring',
      labelNl: 'Buurland',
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
      labelNl: 'Heet',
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
// 5. NEW GAMES: HIGHER/LOWER, NEIGHBOR RUSH, DISTANCE DUEL, CAPITAL SPRINT, NS PINPOINTER
// ---------------------------------------------------------------------------

export type HigherLowerMetric = 'population' | 'area';

export interface HigherLowerRound {
  left: CountryData;
  right: CountryData;
  metric: HigherLowerMetric;
  leftValue: number;
  rightValue: number;
  correctAnswer: 'higher' | 'lower';
}

export function generateHigherLowerRounds(
  seed: string,
  count = 10,
  region: RegionFilter = 'World'
): HigherLowerRound[] {
  const rng = createSeededRng(`higherlower:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? COUNTRIES.filter((c) => c.continent === 'Europe')
      : [...COUNTRIES];
  const shuffled = shuffleWeightedSeeded(pool, getCountrySelectionWeight, rng);
  const rounds: HigherLowerRound[] = [];
  let cursor = 0;

  for (let i = 0; i < count; i++) {
    const metric: HigherLowerMetric = i % 2 === 0 ? 'population' : 'area';
    let left = shuffled[cursor % shuffled.length];
    let right = shuffled[(cursor + 1) % shuffled.length];
    cursor += 1;

    // Ensure distinct countries and meaningfully distinct values
    for (let tries = 0; tries < 25; tries++) {
      const candidate = shuffled[(cursor + tries) % shuffled.length];
      if (candidate.iso2 === left.iso2) continue;
      const lv = metric === 'population' ? left.populationM : getCountryAreaKm2(left.iso2);
      const rv = metric === 'population' ? candidate.populationM : getCountryAreaKm2(candidate.iso2);
      if (lv === rv) continue;
      const ratio = Math.max(lv, rv) / Math.max(0.0001, Math.min(lv, rv));
      // Prefer intriguing yet fair pairs (ratio between 1.10x and 16x) when possible
      if (ratio >= 1.1 && ratio <= 16) {
        right = candidate;
        cursor += tries + 1;
        break;
      }
      right = candidate;
    }

    const leftValue = metric === 'population' ? left.populationM : getCountryAreaKm2(left.iso2);
    const rightValue = metric === 'population' ? right.populationM : getCountryAreaKm2(right.iso2);

    rounds.push({
      left,
      right,
      metric,
      leftValue,
      rightValue,
      correctAnswer: rightValue >= leftValue ? 'higher' : 'lower',
    });
  }

  return rounds;
}

export interface NeighborRushPuzzle {
  target: CountryData;
  neighbors: string[]; // Valid ISO2 neighbor codes that exist in COUNTRY_BY_ISO2
  microstateNeighborCount: number; // Bordering microstates (< 1,000 km²) surfaced as a fair hint cue
  maxMistakes: number;
}

export function generateNeighborRushPuzzle(
  seed: string,
  region: RegionFilter = 'World'
): NeighborRushPuzzle {
  const rng = createSeededRng(`neighborrush:${seed}:${region}`);
  const pool = COUNTRIES.filter((c) => {
    if (region === 'Europe' && c.continent !== 'Europe') return false;
    const validNeighbors = c.borders.filter((iso) => COUNTRY_BY_ISO2.has(iso));
    return validNeighbors.length >= 3 && validNeighbors.length <= 8;
  });

  const target = pickWeightedSeeded(
    pool.length > 0 ? pool : [COUNTRY_BY_ISO2.get('FR')!],
    getCountrySelectionWeight,
    rng
  );
  const neighbors = Array.from(
    new Set(target.borders.filter((iso) => COUNTRY_BY_ISO2.has(iso)))
  );
  const microstateNeighborCount = neighbors.filter((iso) => getCountryAreaKm2(iso) < 1000).length;

  return {
    target,
    neighbors,
    microstateNeighborCount,
    maxMistakes: 3,
  };
}

export function scoreNeighborRush(
  foundCount: number,
  totalNeighbors: number,
  mistakes: number
): number {
  if (totalNeighbors <= 0) return 0;
  const base = Math.round((foundCount / totalNeighbors) * 1000);
  const penalty = mistakes * 75;
  return Math.max(0, Math.min(1000, base - penalty));
}

export interface DistanceDuelRound {
  anchor: CityTarget;
  cityA: CityTarget;
  cityB: CityTarget;
  distanceAKm: number;
  distanceBKm: number;
  closer: 'A' | 'B';
}

export function generateDistanceDuelRounds(
  seed: string,
  count = 8,
  region: RegionFilter = 'World'
): DistanceDuelRound[] {
  const rng = createSeededRng(`distanceduel:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? WORLD_CITIES.filter((c) => c.region === 'Europe')
      : [...WORLD_CITIES];

  const rounds: DistanceDuelRound[] = [];
  const usedAnchors = new Set<string>();

  for (let i = 0; i < count; i++) {
    let bestRound: DistanceDuelRound | null = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      const anchor = pickSeeded(pool, rng);
      if (usedAnchors.has(anchor.id) && attempt < 40) continue;
      const cityA = pickSeeded(pool, rng);
      const cityB = pickSeeded(pool, rng);
      if (anchor.id === cityA.id || anchor.id === cityB.id || cityA.id === cityB.id) continue;

      const dA = haversineKm(anchor.lat, anchor.lon, cityA.lat, cityA.lon);
      const dB = haversineKm(anchor.lat, anchor.lon, cityB.lat, cityB.lon);
      if (dA === dB) continue;

      const maxD = Math.max(dA, dB);
      const diffRatio = Math.abs(dA - dB) / Math.max(1, maxD);
      const candidate: DistanceDuelRound = {
        anchor,
        cityA,
        cityB,
        distanceAKm: dA,
        distanceBKm: dB,
        closer: dA < dB ? 'A' : 'B',
      };
      bestRound = candidate;
      // Sweet spot: close enough to be interesting yet distinct enough to avoid coin-flip ties
      if (diffRatio >= 0.08 && diffRatio <= 0.45) {
        break;
      }
    }
    if (bestRound) {
      usedAnchors.add(bestRound.anchor.id);
      rounds.push(bestRound);
    }
  }

  return rounds;
}

export interface CapitalSprintQuestion {
  country: CountryData;
  options: Array<{ iso2: string; capitalEn: string; capitalNl: string }>;
  correctIso2: string;
}

export function generateCapitalSprintDeck(
  seed: string,
  count = 40,
  region: RegionFilter = 'World'
): CapitalSprintQuestion[] {
  const rng = createSeededRng(`capitalsprint:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? COUNTRIES.filter((c) => c.continent === 'Europe')
      : [...COUNTRIES];

  const deckCountries: CountryData[] = [];
  while (deckCountries.length < count) {
    deckCountries.push(...shuffleWeightedSeeded(pool, getCountrySelectionWeight, rng));
  }

  return deckCountries.slice(0, count).map((country) => {
    const sameContinent = pool.filter(
      (c) => c.iso2 !== country.iso2 && c.continent === country.continent
    );
    const otherCountries = pool.filter(
      (c) => c.iso2 !== country.iso2 && c.continent !== country.continent
    );

    const distractorSource = [
      ...shuffleSeeded(sameContinent, rng).slice(0, 2),
      ...shuffleSeeded(otherCountries, rng),
      ...shuffleSeeded(sameContinent, rng),
    ];

    const seenCapitals = new Set<string>([country.capitalEn.toLowerCase()]);
    const distractors: CountryData[] = [];
    for (const c of distractorSource) {
      const capKey = c.capitalEn.toLowerCase();
      if (!seenCapitals.has(capKey) && c.iso2 !== country.iso2) {
        seenCapitals.add(capKey);
        distractors.push(c);
      }
      if (distractors.length === 3) break;
    }

    const options = shuffleSeeded([country, ...distractors], rng).map((c) => ({
      iso2: c.iso2,
      capitalEn: c.capitalEn,
      capitalNl: c.capitalNl,
    }));

    return {
      country,
      options,
      correctIso2: country.iso2,
    };
  });
}

export function scoreCapitalSprint(correctCount: number, bestStreak: number): number {
  return Math.min(1000, correctCount * 50 + Math.min(150, bestStreak * 10));
}

export function generateDutchStationRounds(seed: string, count = 5): DutchStation[] {
  const rng = createSeededRng(`stationpinpointer:${seed}`);
  return shuffleSeeded(DUTCH_STATIONS, rng).slice(0, count);
}

export function scoreDutchStationDistance(distanceKm: number, hintUsed = false): number {
  let raw: number;
  if (distanceKm <= 4) {
    raw = 200;
  } else {
    raw = Math.max(0, Math.round(200 * Math.exp(-(distanceKm - 4) / 48)));
  }
  return hintUsed ? Math.max(0, raw - 20) : raw;
}

export function generateNlWaterRounds(seed: string, count = 5): NlWaterFeature[] {
  const rng = createSeededRng(`nlwater:${seed}`);
  return shuffleSeeded(NL_WATER_FEATURES, rng).slice(0, count);
}

export function scoreNlWaterDistance(distanceKm: number, hintUsed = false): number {
  let raw: number;
  if (distanceKm <= 8) {
    raw = 200;
  } else {
    raw = Math.max(0, Math.round(200 * Math.exp(-(distanceKm - 8) / 56)));
  }
  return hintUsed ? Math.max(0, raw - 20) : raw;
}

export function generateNlProvinceRounds(seed: string, count = 5): DutchCityTarget[] {
  const rng = createSeededRng(`nlprovinces:${seed}`);
  const shuffled = shuffleSeeded(NL_PROVINCE_CITIES, rng);
  // Prefer distinct provinces so every 5-round daily spans 5 different Dutch provinces
  const picked: DutchCityTarget[] = [];
  const usedProvinces = new Set<string>();
  for (const city of shuffled) {
    if (picked.length >= count) break;
    if (!usedProvinces.has(city.provinceId)) {
      usedProvinces.add(city.provinceId);
      picked.push(city);
    }
  }
  if (picked.length < count) {
    for (const city of shuffled) {
      if (picked.length >= count) break;
      if (!picked.some((p) => p.id === city.id)) picked.push(city);
    }
  }
  return picked;
}

export function scoreNlProvinceRound(
  provinceCorrect: boolean,
  distanceKm: number,
  hintUsed = false
): { provinceScore: number; pinScore: number; totalScore: number } {
  const provinceScore = provinceCorrect ? 50 : 0;
  let pinScore: number;
  if (distanceKm <= 6) {
    pinScore = 150;
  } else {
    pinScore = Math.max(0, Math.round(150 * Math.exp(-(distanceKm - 6) / 48)));
  }
  const rawTotal = provinceScore + pinScore;
  const totalScore = hintUsed ? Math.max(0, rawTotal - 20) : rawTotal;
  return { provinceScore, pinScore, totalScore };
}

// ---------------------------------------------------------------------------
// 6. DAILY PAYLOAD BUNDLE, MINI DAILY 5 & EMOJI SHARE CARDS
// ---------------------------------------------------------------------------

export interface DailyBundlePayload {
  date: string;
  miniDailyGames: GameId[];
  spoordle: RouteItem[];
  silhouetteIso2: string;
  heatmapIso2: string;
  borderroute: BorderRoutePuzzle;
  flagrevealIso2: string;
  pinpointer: CityTarget[];
  geogridSeed: string;
  capitaldeductionIso2: string;
  higherlowerSeed: string;
  neighborrushIso2: string;
  distanceduelSeed: string;
  capitalsprintSeed: string;
  stationpinpointerIds: string[];
  coordduelSeed: string;
  climatedetectiveSeed: string;
  physicalatlasIds: string[];
  antipodeIds: string[];
  nlwaterIds: string[];
  nlprovincesIds: string[];
  landmarksIds: string[];
}

export function buildDailyBundle(dateStr: string): DailyBundlePayload {
  return {
    date: dateStr,
    miniDailyGames: generateMiniDailyGames(dateStr),
    spoordle: generateSpoordleRounds(dateStr, DAILY_ROUNDS),
    silhouetteIso2: pickCountryForGame('silhouette', dateStr).iso2,
    heatmapIso2: pickCountryForGame('heatmap', dateStr).iso2,
    borderroute: generateBorderRoutePuzzle(dateStr),
    flagrevealIso2: pickCountryForGame('flagreveal', dateStr).iso2,
    pinpointer: generatePinpointerCities(dateStr, 5),
    geogridSeed: dateStr,
    capitaldeductionIso2: pickCountryForGame('capitaldeduction', dateStr).iso2,
    higherlowerSeed: dateStr,
    neighborrushIso2: generateNeighborRushPuzzle(dateStr).target.iso2,
    distanceduelSeed: dateStr,
    capitalsprintSeed: dateStr,
    stationpinpointerIds: generateDutchStationRounds(dateStr, 5).map((s) => s.id),
    coordduelSeed: dateStr,
    climatedetectiveSeed: dateStr,
    physicalatlasIds: generatePhysicalAtlasRounds(dateStr, 5).map((f) => f.id),
    antipodeIds: generateAntipodeRounds(dateStr, 5).map((r) => r.origin.id),
    nlwaterIds: generateNlWaterRounds(dateStr, 5).map((f) => f.id),
    nlprovincesIds: generateNlProvinceRounds(dateStr, 5).map((c) => c.id),
    landmarksIds: generateLandmarkRounds(dateStr, 5).map((l) => l.id),
  };
}

export function buildEmojiShareCard(params: {
  gameName: string;
  dateLabel: string;
  score: number;
  maxScore: number;
  rows: string[];
  url?: string;
}): string {
  const pct =
    params.maxScore > 0
      ? Math.min(100, Math.max(0, Math.round((params.score / params.maxScore) * 100)))
      : 0;
  const lines = [
    `dailyglobe.nl — ${params.gameName} (${params.dateLabel})`,
    `Score: ${params.score} / ${params.maxScore} (${pct}%)`,
    ...params.rows,
  ];
  if (params.url) {
    lines.push(params.url);
  }
  return lines.join('\n');
}
