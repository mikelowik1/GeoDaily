import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAntipode,
  formatLat,
  formatLon,
  generateAntipodeRounds,
  generateClimateRounds,
  generateCoordDuelRounds,
  generatePhysicalAtlasRounds,
  scoreAntipodeDistance,
  scorePhysicalFeatureDistance,
} from './realGeoLogic';

test('computeAntipode mirrors latitude and shifts longitude by 180° accurately', () => {
  // Madrid (40.42 N, 3.70 W) -> near Weber, New Zealand (40.42 S, 176.30 E)
  const madridAnti = computeAntipode(40.42, -3.7);
  assert.equal(madridAnti.lat, -40.42);
  assert.equal(madridAnti.lon, 176.3);

  // Double antipode returns original coordinates
  const back = computeAntipode(madridAnti.lat, madridAnti.lon);
  assert.equal(back.lat, 40.42);
  assert.equal(back.lon, -3.7);

  // Equator prime meridian -> 0, 180
  const eq = computeAntipode(0, 0);
  assert.equal(eq.lat, 0);
  assert.equal(eq.lon, 180);

  assert.equal(formatLat(-33.87), '33.87° S');
  assert.equal(formatLon(-74.01), '74.01° W');
});

test('generateCoordDuelRounds returns 8 deterministic distinct north/east duels', () => {
  const a = generateCoordDuelRounds('2026-12-07', 8, 'World');
  const b = generateCoordDuelRounds('2026-12-07', 8, 'World');
  assert.equal(a.length, 8);
  assert.deepEqual(a, b);
  for (const r of a) {
    assert.notEqual(r.placeA.id, r.placeB.id);
    const valA = r.axis === 'north' ? r.placeA.lat : r.placeA.lon;
    const valB = r.axis === 'north' ? r.placeB.lat : r.placeB.lon;
    assert.equal(r.winner, valA > valB ? 'A' : 'B');
  }
});

test('generateClimateRounds returns 5 stations with 4 unique options and 12-month data', () => {
  const rounds = generateClimateRounds('2026-12-07', 5, 'World');
  assert.equal(rounds.length, 5);
  for (const r of rounds) {
    assert.equal(r.station.tempC.length, 12);
    assert.equal(r.station.precipMm.length, 12);
    assert.equal(r.options.length, 4);
    assert.ok(r.options.some((o) => o.id === r.station.id));
    assert.equal(new Set(r.options.map((o) => o.id)).size, 4);
  }
});

test('generatePhysicalAtlasRounds picks 5 unique features with category variety and valid scoring', () => {
  const features = generatePhysicalAtlasRounds('2026-12-07', 5, 'World');
  assert.equal(features.length, 5);
  assert.equal(new Set(features.map((f) => f.id)).size, 5);
  assert.ok(new Set(features.map((f) => f.category)).size >= 4);
  assert.equal(scorePhysicalFeatureDistance(20, 'World', false), 1000);
  assert.equal(scorePhysicalFeatureDistance(20, 'World', true), 900);
});

test('generateAntipodeRounds picks 5 unique origins and scores accurately', () => {
  const rounds = generateAntipodeRounds('2026-12-07', 5);
  assert.equal(rounds.length, 5);
  assert.equal(new Set(rounds.map((r) => r.origin.id)).size, 5);
  assert.equal(scoreAntipodeDistance(30), 1000);
  assert.ok(scoreAntipodeDistance(1500) > 400 && scoreAntipodeDistance(1500) < 650);
});
