import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_QUIZ_COUNTRIES } from '../data/worldQuizData';
import {
  buildTypingChallengeUrl,
  decodeTypingChallenge,
  encodeTypingChallenge,
  findTypingMatch,
  formatStopwatch,
  formatStopwatchShort,
  getCountriesForScope,
  matchesSpecificCountry,
  normalizeQuizInput,
} from './typingQuizLogic';
import { parseRouteFromLocation } from '../utils/router';

test('WORLD_QUIZ_COUNTRIES contains all 197 unique sovereign states across all 6 continents with NL & EN names and capitals', () => {
  assert.equal(WORLD_QUIZ_COUNTRIES.length, 197);

  const isoSet = new Set<string>();
  const continents = new Set<string>();
  for (const c of WORLD_QUIZ_COUNTRIES) {
    assert.ok(!isoSet.has(c.iso2), `Duplicate ISO2: ${c.iso2}`);
    isoSet.add(c.iso2);
    continents.add(c.continent);
    assert.ok(c.nameEn.trim().length > 0, `Missing nameEn for ${c.iso2}`);
    assert.ok(c.nameNl.trim().length > 0, `Missing nameNl for ${c.iso2}`);
    assert.ok(c.capitalEn.trim().length > 0, `Missing capitalEn for ${c.iso2}`);
    assert.ok(c.capitalNl.trim().length > 0, `Missing capitalNl for ${c.iso2}`);
  }

  assert.equal(continents.size, 6);
  assert.equal(getCountriesForScope('World').length, 197);
  assert.equal(getCountriesForScope('Europe').length, 46);
  assert.equal(getCountriesForScope('Asia').length, 48);
  assert.equal(getCountriesForScope('Africa').length, 54);
  assert.equal(getCountriesForScope('North America').length, 23);
  assert.equal(getCountriesForScope('South America').length, 12);
  assert.equal(getCountriesForScope('Oceania').length, 14);
});

test('Typing matcher accepts both Dutch & English country names, accents, and aliases', () => {
  const europe = getCountriesForScope('Europe');
  const found = new Set<string>();

  // Dutch names & without accents
  assert.equal(findTypingMatch('Belgie', europe, found, 'countries')?.iso2, 'BE');
  assert.equal(findTypingMatch('Verenigd Koninkrijk', europe, found, 'countries')?.iso2, 'GB');
  assert.equal(findTypingMatch('VK', europe, found, 'countries')?.iso2, 'GB');
  assert.equal(findTypingMatch('Tsjechië', europe, found, 'countries')?.iso2, 'CZ');
  assert.equal(findTypingMatch('Oostenrijk', europe, found, 'countries')?.iso2, 'AT');
  assert.equal(findTypingMatch('Vaticaanstad', europe, found, 'countries')?.iso2, 'VA');

  // English names & aliases
  assert.equal(findTypingMatch('United Kingdom', europe, found, 'countries')?.iso2, 'GB');
  assert.equal(findTypingMatch('Czech Republic', europe, found, 'countries')?.iso2, 'CZ');
  assert.equal(findTypingMatch('Bosnia & Herzegovina', europe, found, 'countries')?.iso2, 'BA');

  // Already found countries are skipped
  found.add('BE');
  assert.equal(findTypingMatch('Belgium', europe, found, 'countries'), null);

  // World aliases (St / Sint normalization)
  const world = getCountriesForScope('World');
  assert.equal(findTypingMatch('St. Lucia', world, new Set(), 'countries')?.iso2, 'LC');
  assert.equal(findTypingMatch('Sint Lucia', world, new Set(), 'countries')?.iso2, 'LC');
  assert.equal(findTypingMatch('Verenigde Staten', world, new Set(), 'countries')?.iso2, 'US');
  assert.equal(findTypingMatch('USA', world, new Set(), 'countries')?.iso2, 'US');
});

test('Typing matcher accepts both Dutch & English capitals in free-order and single-country modes', () => {
  const world = getCountriesForScope('World');
  const found = new Set<string>();

  assert.equal(findTypingMatch('Parijs', world, found, 'capitals')?.iso2, 'FR');
  assert.equal(findTypingMatch('Paris', world, found, 'capitals')?.iso2, 'FR');
  assert.equal(findTypingMatch('Wenen', world, found, 'capitals')?.iso2, 'AT');
  assert.equal(findTypingMatch('Vienna', world, found, 'capitals')?.iso2, 'AT');
  assert.equal(findTypingMatch('Lissabon', world, found, 'capitals')?.iso2, 'PT');
  assert.equal(findTypingMatch('Caïro', world, found, 'capitals')?.iso2, 'EG');
  assert.equal(findTypingMatch('Cairo', world, found, 'capitals')?.iso2, 'EG');
  assert.equal(findTypingMatch('Tokio', world, found, 'capitals')?.iso2, 'JP');
  assert.equal(findTypingMatch('Peking', world, found, 'capitals')?.iso2, 'CN');
  assert.equal(findTypingMatch('Beijing', world, found, 'capitals')?.iso2, 'CN');
  assert.equal(findTypingMatch('Washington', world, found, 'capitals')?.iso2, 'US');
  assert.equal(findTypingMatch('Mexico-Stad', world, found, 'capitals')?.iso2, 'MX');

  const nl = world.find((c) => c.iso2 === 'NL')!;
  assert.equal(matchesSpecificCountry('amsterdam', nl, 'capitals'), true);
  assert.equal(matchesSpecificCountry('rotterdam', nl, 'capitals'), false);
});

test('Stopwatch formatter and static challenge link encode/decode round-trip cleanly', () => {
  assert.equal(formatStopwatch(0), '00:00.0');
  assert.equal(formatStopwatch(125_400), '02:05.4');
  assert.equal(formatStopwatchShort(125_400), '02:05');
  assert.equal(normalizeQuizInput("  Côte d'Ivoire "), 'cote divoire');

  const payload = {
    v: 1 as const,
    mode: 'capitals' as const,
    scope: 'Europe' as const,
    challengerName: 'Mike',
    found: 46,
    total: 46,
    elapsedMs: 134_200,
    completed: true,
  };

  const token = encodeTypingChallenge(payload);
  const decoded = decodeTypingChallenge(token);
  assert.deepEqual(decoded, payload);

  const url = buildTypingChallengeUrl(payload, 'https://dailyglobe.nl');
  assert.ok(url.startsWith('https://dailyglobe.nl/hoofdsteden-quiz?quiz='));

  const parsed = parseRouteFromLocation('/hoofdsteden-quiz', `?quiz=${token}`);
  assert.equal(parsed.typingQuizMode, 'capitals');
  assert.equal(parsed.typingChallengeToken, token);

  assert.equal(parseRouteFromLocation('/landen-quiz', '').typingQuizMode, 'countries');
  assert.equal(parseRouteFromLocation('/hoofdsteden-quiz', '').typingQuizMode, 'capitals');
  assert.equal(parseRouteFromLocation('/vlaggen-quiz', '').typingQuizMode, 'flags');
  assert.equal(parseRouteFromLocation('/flags-quiz', '').typingQuizMode, 'flags');
});

test('All 197 Flags mode accepts bilingual country names and round-trips static /vlaggen-quiz challenge links', () => {
  const world = getCountriesForScope('World');
  const found = new Set<string>();
  assert.equal(findTypingMatch('Zwitserland', world, found, 'flags')?.iso2, 'CH');
  assert.equal(findTypingMatch('Switzerland', world, found, 'flags')?.iso2, 'CH');

  const jp = world.find((c) => c.iso2 === 'JP')!;
  assert.equal(matchesSpecificCountry('japan', jp, 'flags'), true);
  assert.equal(matchesSpecificCountry('tokio', jp, 'flags'), false);

  const flagPayload = {
    v: 1 as const,
    mode: 'flags' as const,
    scope: 'World' as const,
    challengerName: 'Sanne',
    found: 197,
    total: 197,
    elapsedMs: 412_300,
    completed: true,
  };
  const token = encodeTypingChallenge(flagPayload);
  assert.deepEqual(decodeTypingChallenge(token), flagPayload);
  const url = buildTypingChallengeUrl(flagPayload, 'https://dailyglobe.nl');
  assert.ok(url.startsWith('https://dailyglobe.nl/vlaggen-quiz?quiz='));
});
