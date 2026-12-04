import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compassBearing,
  fuzzySearch,
  generateJoinCode,
  haversineKm,
  proximityPercent,
} from './geoMath';
import { DUTCH_STATIONS } from '../data/dutchStations';
import { COUNTRIES } from '../data/countries';

test('haversineKm computes accurate Amsterdam to Paris distance', () => {
  const dist = haversineKm(52.3676, 4.9041, 48.8566, 2.3522);
  assert.ok(dist >= 420 && dist <= 440, `Expected ~430km, got ${dist}`);
});

test('compassBearing returns cardinal direction and arrow', () => {
  const south = compassBearing(52.37, 4.9, 48.86, 4.9);
  assert.equal(south.cardinal, 'S');
  assert.equal(south.arrow, '↓');

  const east = compassBearing(52.0, 4.0, 52.0, 12.0);
  assert.equal(east.cardinal, 'E');
  assert.equal(east.arrow, '→');
});

test('proximityPercent scales cleanly from 100 at 0km down to 0', () => {
  assert.equal(proximityPercent(0), 100);
  assert.ok(proximityPercent(1000) > 90);
  assert.equal(proximityPercent(20000), 0);
});

test('fuzzySearch resolves Dutch station aliases and typos', () => {
  const getTerms = (s: (typeof DUTCH_STATIONS)[number]) => [s.name, s.id, ...s.aliases];

  const bosch = fuzzySearch('Den Bosch', DUTCH_STATIONS, getTerms);
  assert.equal(bosch[0]?.item.id, 'HT');
  assert.equal(bosch[0]?.item.name, "'s-Hertogenbosch");

  const haag = fuzzySearch("'s-Gravenhage", DUTCH_STATIONS, getTerms);
  assert.equal(haag[0]?.item.id, 'GVC');

  const utrecht = fuzzySearch('Utrecht CS', DUTCH_STATIONS, getTerms);
  assert.equal(utrecht[0]?.item.id, 'UT');

  // Typo tolerance
  const typo = fuzzySearch('Eindhovn', DUTCH_STATIONS, getTerms);
  assert.equal(typo[0]?.item.id, 'EHV');
});

test('fuzzySearch resolves country aliases in EN and NL', () => {
  const getTerms = (c: (typeof COUNTRIES)[number]) => [c.nameEn, c.nameNl, c.iso2, ...c.aliases];

  const uk = fuzzySearch('UK', COUNTRIES, getTerms);
  assert.equal(uk[0]?.item.iso2, 'GB');

  const nl = fuzzySearch('Nederlnd', COUNTRIES, getTerms);
  assert.equal(nl[0]?.item.iso2, 'NL');
});

test('generateJoinCode produces 6 chars excluding 0/O/1/I', () => {
  for (let i = 0; i < 40; i++) {
    const code = generateJoinCode();
    assert.equal(code.length, 6);
    assert.ok(!/[0O1I]/.test(code), `Code contained ambiguous char: ${code}`);
  }
});
