import {
  ANTIPODE_ORIGINS,
  CLIMATE_STATIONS,
  COORD_SHOWDOWN_PLACES,
  ClimateStation,
  CoordPlace,
  PHYSICAL_FEATURES,
  PhysicalFeature,
} from '../data/realGeoData';
import { createSeededRng, pickSeeded, shuffleSeeded } from './geoMath';
import { RegionFilter } from './gameLogic';

// ---------------------------------------------------------------------------
// 1. LATITUDE & MERIDIAN SHOWDOWN (Further North / Further East)
// ---------------------------------------------------------------------------

export type CoordAxis = 'north' | 'east';

export interface CoordDuelRound {
  axis: CoordAxis;
  placeA: CoordPlace;
  placeB: CoordPlace;
  winner: 'A' | 'B';
}

export function formatLat(lat: number): string {
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
}

export function formatLon(lon: number): string {
  return `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
}

export function generateCoordDuelRounds(
  seed: string,
  count = 8,
  region: RegionFilter = 'World'
): CoordDuelRound[] {
  const rng = createSeededRng(`coordduel:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? COORD_SHOWDOWN_PLACES.filter((p) => p.region === 'Europe')
      : [...COORD_SHOWDOWN_PLACES];

  const rounds: CoordDuelRound[] = [];
  const usedPairs = new Set<string>();

  for (let i = 0; i < count; i++) {
    const axis: CoordAxis = i % 2 === 0 ? 'north' : 'east';
    let best: CoordDuelRound | null = null;

    for (let attempt = 0; attempt < 90; attempt++) {
      const a = pickSeeded(pool, rng);
      const b = pickSeeded(pool, rng);
      if (a.id === b.id) continue;
      const pairKey = [a.id, b.id].sort().join(':');
      if (usedPairs.has(pairKey)) continue;

      const valA = axis === 'north' ? a.lat : a.lon;
      const valB = axis === 'north' ? b.lat : b.lon;
      const diff = Math.abs(valA - valB);
      if (diff < 0.05) continue;

      const candidate: CoordDuelRound = {
        axis,
        placeA: a,
        placeB: b,
        winner: valA > valB ? 'A' : 'B',
      };
      best = candidate;

      // Prefer deceptive close pairs (0.1° to 12° apart on the tested axis, while separated on the other axis!)
      const otherDiff = axis === 'north' ? Math.abs(a.lon - b.lon) : Math.abs(a.lat - b.lat);
      if (diff <= 11 && otherDiff >= 8) {
        break;
      }
    }

    if (best) {
      usedPairs.add([best.placeA.id, best.placeB.id].sort().join(':'));
      rounds.push(best);
    }
  }

  return rounds;
}

// ---------------------------------------------------------------------------
// 2. CLIMATE DETECTIVE (Walter-Lieth Climograph & Köppen Quiz)
// ---------------------------------------------------------------------------

export interface ClimateRound {
  station: ClimateStation;
  options: ClimateStation[];
}

export function generateClimateRounds(
  seed: string,
  count = 5,
  region: RegionFilter = 'World'
): ClimateRound[] {
  const rng = createSeededRng(`climatedetective:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? CLIMATE_STATIONS.filter((s) => s.region === 'Europe')
      : [...CLIMATE_STATIONS];

  const chosen = shuffleSeeded(pool, rng).slice(0, count);
  return chosen.map((station) => {
    const distractors = shuffleSeeded(
      pool.filter((s) => s.id !== station.id),
      rng
    ).slice(0, 3);
    const options = shuffleSeeded([station, ...distractors], rng);
    return { station, options };
  });
}

// ---------------------------------------------------------------------------
// 3. PHYSICAL ATLAS PINPOINTER (Straits, Peaks, Deserts, Lakes, Deltas)
// ---------------------------------------------------------------------------

export function generatePhysicalAtlasRounds(
  seed: string,
  count = 5,
  region: RegionFilter = 'World'
): PhysicalFeature[] {
  const rng = createSeededRng(`physicalatlas:${seed}:${region}`);
  const pool =
    region === 'Europe'
      ? PHYSICAL_FEATURES.filter((f) => f.region === 'Europe')
      : [...PHYSICAL_FEATURES];

  // Try to maximize category variety across the 5 daily rounds
  const shuffled = shuffleSeeded(pool, rng);
  const picked: PhysicalFeature[] = [];
  const seenCats = new Set<string>();

  for (const f of shuffled) {
    if (!seenCats.has(f.category)) {
      picked.push(f);
      seenCats.add(f.category);
    }
    if (picked.length === count) return picked;
  }

  for (const f of shuffled) {
    if (!picked.some((p) => p.id === f.id)) {
      picked.push(f);
    }
    if (picked.length === count) break;
  }
  return picked;
}

export function scorePhysicalFeatureDistance(
  distanceKm: number,
  region: RegionFilter = 'World',
  hintUsed = false
): number {
  const scale = region === 'Europe' ? 500 : 1800;
  const raw =
    distanceKm <= 35
      ? 1000
      : Math.max(0, Math.round(1000 * Math.exp(-(distanceKm - 35) / scale)));
  return hintUsed ? Math.max(0, raw - 100) : raw;
}

// ---------------------------------------------------------------------------
// 4. ANTIPODE HUNTER (Opposite Side of Earth)
// ---------------------------------------------------------------------------

export interface AntipodeRound {
  origin: CoordPlace;
  antipodeLat: number;
  antipodeLon: number;
}

export function computeAntipode(lat: number, lon: number): { lat: number; lon: number } {
  const antiLat = Number((-lat).toFixed(4));
  let antiLon = lon > 0 ? lon - 180 : lon + 180;
  if (antiLon > 180) antiLon -= 360;
  if (antiLon <= -180) antiLon += 360;
  return {
    lat: antiLat === 0 ? 0 : antiLat,
    lon: Number(antiLon.toFixed(4)),
  };
}

export function generateAntipodeRounds(seed: string, count = 5): AntipodeRound[] {
  const rng = createSeededRng(`antipode:${seed}`);
  return shuffleSeeded(ANTIPODE_ORIGINS, rng)
    .slice(0, count)
    .map((origin) => {
      const anti = computeAntipode(origin.lat, origin.lon);
      return {
        origin,
        antipodeLat: anti.lat,
        antipodeLon: anti.lon,
      };
    });
}

export function scoreAntipodeDistance(distanceKm: number): number {
  if (distanceKm <= 60) return 1000;
  return Math.max(0, Math.round(1000 * Math.exp(-(distanceKm - 60) / 2200)));
}
