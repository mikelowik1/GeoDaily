import {
  CONTINENT_LABELS,
  QUIZ_SCOPES,
  QuizScope,
  WORLD_QUIZ_COUNTRIES,
  WorldQuizCountry,
} from '../data/worldQuizData';
import { Lang } from '../data/i18n';

export type TypingQuizMode = 'countries' | 'capitals';

export interface TypingQuizBestRecord {
  bestFound: number;
  total: number;
  bestElapsedMs: number;
  completed: boolean;
  achievedAt: number;
}

export interface TypingQuizChallenge {
  v: 1;
  mode: TypingQuizMode;
  scope: QuizScope;
  challengerName: string;
  found: number;
  total: number;
  elapsedMs: number;
  completed: boolean;
}

const BESTS_STORAGE_KEY = 'dailyglobe_typing_bests_v1';

/**
 * Accent-insensitive, punctuation-insensitive normalizer that accepts both
 * Dutch & English spellings, hyphens, apostrophes, and common abbreviations.
 */
export function normalizeQuizInput(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`´.,]/g, '')
    .replace(/[-–—/]/g, ' ')
    .replace(/\b(st|sint)\b/g, 'saint')
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCountriesForScope(scope: QuizScope): WorldQuizCountry[] {
  if (scope === 'World') return [...WORLD_QUIZ_COUNTRIES];
  return WORLD_QUIZ_COUNTRIES.filter((c) => c.continent === scope);
}

export function getAcceptedAnswersForCountry(
  country: WorldQuizCountry,
  mode: TypingQuizMode
): string[] {
  const rawList =
    mode === 'countries'
      ? [country.nameEn, country.nameNl, ...(country.aliases ?? [])]
      : [country.capitalEn, country.capitalNl, ...(country.capitalAliases ?? [])];

  const normalized = new Set<string>();
  for (const item of rawList) {
    const clean = normalizeQuizInput(item);
    if (clean) {
      normalized.add(clean);
      // Also allow matching without leading "the " or "de "
      if (clean.startsWith('the ')) normalized.add(clean.slice(4));
      if (clean.startsWith('de ')) normalized.add(clean.slice(3));
    }
  }
  return Array.from(normalized);
}

/**
 * Matches typed text against unfound countries (or capitals) in the active scope.
 * Returns the matched country immediately upon exact normalized match (JetPunk/Sporcle feel).
 */
export function findTypingMatch(
  rawInput: string,
  pool: readonly WorldQuizCountry[],
  foundSet: ReadonlySet<string>,
  mode: TypingQuizMode
): WorldQuizCountry | null {
  const norm = normalizeQuizInput(rawInput);
  if (norm.length < 2) return null;

  for (const country of pool) {
    if (foundSet.has(country.iso2)) continue;
    const accepted = getAcceptedAnswersForCountry(country, mode);
    if (accepted.includes(norm)) {
      return country;
    }
  }
  return null;
}

/**
 * Checks whether typed text matches a specific target country (used in Country-by-Country prompt mode).
 */
export function matchesSpecificCountry(
  rawInput: string,
  country: WorldQuizCountry,
  mode: TypingQuizMode
): boolean {
  const norm = normalizeQuizInput(rawInput);
  if (norm.length < 2) return false;
  return getAcceptedAnswersForCountry(country, mode).includes(norm);
}

export function formatStopwatch(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatStopwatchShort(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeTypingChallenge(challenge: TypingQuizChallenge): string {
  return toBase64Url(JSON.stringify(challenge));
}

export function decodeTypingChallenge(token: string): TypingQuizChallenge | null {
  try {
    const clean = token.trim();
    if (!clean) return null;
    const raw = JSON.parse(fromBase64Url(clean)) as Partial<TypingQuizChallenge>;
    if (raw.v !== 1) return null;
    if (raw.mode !== 'countries' && raw.mode !== 'capitals') return null;
    if (!raw.scope || !QUIZ_SCOPES.includes(raw.scope as QuizScope)) return null;
    if (typeof raw.found !== 'number' || typeof raw.total !== 'number' || typeof raw.elapsedMs !== 'number') {
      return null;
    }
    return {
      v: 1,
      mode: raw.mode,
      scope: raw.scope as QuizScope,
      challengerName: (raw.challengerName || 'Explorer').slice(0, 32),
      found: Math.max(0, Math.min(raw.total, Math.round(raw.found))),
      total: Math.max(1, Math.round(raw.total)),
      elapsedMs: Math.max(0, Math.round(raw.elapsedMs)),
      completed: Boolean(raw.completed),
    };
  } catch {
    return null;
  }
}

export function buildTypingChallengeUrl(challenge: TypingQuizChallenge, origin?: string): string {
  const base =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl');
  const slug = challenge.mode === 'countries' ? '/landen-quiz' : '/hoofdsteden-quiz';
  return `${base}${slug}?quiz=${encodeURIComponent(encodeTypingChallenge(challenge))}`;
}

export function buildTypingShareText(
  challenge: TypingQuizChallenge,
  lang: Lang,
  shareUrl: string
): string {
  const scopeLabel = CONTINENT_LABELS[challenge.scope][lang];
  const pct = Math.round((challenge.found / Math.max(1, challenge.total)) * 100);
  const timeStr = formatStopwatchShort(challenge.elapsedMs);
  const title =
    challenge.mode === 'countries'
      ? lang === 'nl'
        ? `Alle Landen (${scopeLabel})`
        : `All Countries (${scopeLabel})`
      : lang === 'nl'
        ? `Alle Hoofdsteden (${scopeLabel})`
        : `All Capitals (${scopeLabel})`;

  if (lang === 'nl') {
    return [
      `🌍 dailyglobe.nl — ${title}`,
      `${challenge.completed ? '🏆' : '⏱️'} ${challenge.found}/${challenge.total} (${pct}%) in ${timeStr}`,
      `Kun jij mijn score en tijd verslaan?`,
      shareUrl,
    ].join('\n');
  }
  return [
    `🌍 dailyglobe.nl — ${title}`,
    `${challenge.completed ? '🏆' : '⏱️'} ${challenge.found}/${challenge.total} (${pct}%) in ${timeStr}`,
    `Can you beat my score & time?`,
    shareUrl,
  ].join('\n');
}

export function getBestRecordKey(mode: TypingQuizMode, scope: QuizScope): string {
  return `${mode}:${scope}`;
}

export function loadTypingBests(): Record<string, TypingQuizBestRecord> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(BESTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TypingQuizBestRecord>) : {};
  } catch {
    return {};
  }
}

/**
 * Updates personal best if the player found more items OR tied their best count in a faster time.
 */
export function saveTypingBestIfImproved(
  mode: TypingQuizMode,
  scope: QuizScope,
  found: number,
  total: number,
  elapsedMs: number
): { isNewBest: boolean; record: TypingQuizBestRecord } {
  const all = loadTypingBests();
  const key = getBestRecordKey(mode, scope);
  const prev = all[key];
  const completed = found >= total;

  const isNewBest =
    !prev ||
    found > prev.bestFound ||
    (found === prev.bestFound && found > 0 && elapsedMs < prev.bestElapsedMs);

  const nextRecord: TypingQuizBestRecord = isNewBest
    ? { bestFound: found, total, bestElapsedMs: elapsedMs, completed, achievedAt: Date.now() }
    : prev;

  if (isNewBest && typeof localStorage !== 'undefined') {
    all[key] = nextRecord;
    try {
      localStorage.setItem(BESTS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore quota errors
    }
  }
  return { isNewBest, record: nextRecord };
}
