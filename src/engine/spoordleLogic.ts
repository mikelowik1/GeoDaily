import { RouteItem, SPOORDLE_ROUTES } from '../data/spoordleRoutesData';
import { Lang } from '../data/i18n';
import { createSeededRng } from './geoMath';

export type { RouteItem, RouteLegDetail } from '../data/spoordleRoutesData';
export { SPOORDLE_ROUTES } from '../data/spoordleRoutesData';

export type SpoordleMode = 'daily' | 'practice' | 'survival';
export type PracticeFilter = 'all' | 'direct' | 'transfer';
export type PracticeDifficulty = 'all' | 'major' | 'short' | 'long';

export interface SpoordleRoundScore {
  timeScore: number;
  bonusScore: number;
  guess: number;
  realTime: number;
  vertrek: string;
  aankomst: string;
  hadTransfer: boolean;
  transferCorrect: boolean;
  hintUsed: boolean;
  lifeLost?: boolean;
}

export const DAILY_ROUNDS = 5;
export const CHALLENGE_ROUNDS = 5;
export const MAX_TIME_SCORE = 1000;
export const BONUS_SCORE = 250;
export const HINT_PENALTY = 100;
export const SURVIVAL_MAX_LIVES = 3;
export const SURVIVAL_MARGIN_MINUTES = 15;

const MAJOR_NS_STATIONS = new Set([
  'amsterdam centraal',
  'amsterdam sloterdijk',
  'amsterdam zuid',
  'utrecht centraal',
  'rotterdam centraal',
  'den haag centraal',
  'den haag hs',
  'eindhoven centraal',
  'schiphol airport',
  'zwolle',
  'groningen',
  'leeuwarden',
  'arnhem centraal',
  'nijmegen',
  'amersfoort centraal',
  "'s-hertogenbosch",
  'breda',
  'tilburg',
  'maastricht',
  'leiden centraal',
  'haarlem',
  'delft',
  'alkmaar',
  'almere centrum',
  'enschede',
  'deventer',
  'gouda',
  'hilversum',
  'dordrecht',
  'roosendaal',
  'venlo',
  'sittard',
  'heerlen',
  'vlissingen',
]);

// Alias lookup so typing "Den Bosch", "Utrecht CS", "Den Haag", or NS station codes works in autocomplete
export const STATION_ALIASES: Record<string, string[]> = {
  "'s-hertogenbosch": ['den bosch', 's-hertogenbosch', 'shertogenbosch', 'ht'],
  'amsterdam centraal': ['amsterdam cs', 'ams', 'asd', 'centraal station amsterdam'],
  'utrecht centraal': ['utrecht cs', 'ut'],
  'rotterdam centraal': ['rotterdam cs', 'rtd'],
  'den haag centraal': ["'s-gravenhage", 's-gravenhage', 'the hague', 'den haag cs', 'gvc'],
  'den haag hs': ['hollands spoor', 'gv', 'the hague hs'],
  'eindhoven centraal': ['eindhoven cs', 'ehv'],
  'leiden centraal': ['leiden cs', 'ledn'],
  'arnhem centraal': ['arnhem cs', 'ah'],
  'amersfoort centraal': ['amersfoort cs', 'amf'],
  'schiphol airport': ['schiphol', 'shl', 'amsterdam airport'],
  'groningen': ['gn'],
  'zwolle': ['zl'],
  'maastricht': ['mt'],
  'nijmegen': ['nm'],
  'breda': ['bd'],
  'tilburg': ['tb'],
  'haarlem': ['hlm'],
  'delft': ['dt'],
  'gouda': ['gd'],
  'dordrecht': ['ddr'],
  'leeuwarden': ['lw'],
  'enschede': ['es'],
  'deventer': ['dv'],
  'alkmaar': ['amr'],
  'roosendaal': ['rsd'],
  'vlissingen': ['vs'],
  'venlo': ['vl'],
  'sittard': ['std'],
  'heerlen': ['hrl'],
  'hilversum': ['hvs'],
  'almere centrum': ['alm'],
};

export function cleanStationName(name: string): string {
  return name.replace(/\s*\(NL\)\s*$/i, '').replace(/\s+/g, ' ').trim();
}

export function formatTime(minutes: number, lang: Lang = 'nl'): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  const hourUnit = lang === 'nl' ? 'u' : 'h';
  if (h === 0) return `${m} min`;
  return `${h}${hourUnit} ${String(m).padStart(2, '0')}m`;
}

export function formatDiffLabel(guess: number, realTime: number, lang: Lang = 'nl'): string {
  const diff = guess - realTime;
  const abs = Math.abs(diff);
  if (abs === 0) {
    return lang === 'nl' ? 'Exact op de minuut goed geraden!' : 'Spot on — exact to the minute!';
  }
  if (diff < 0) {
    return lang === 'nl'
      ? `Je schatte ${abs} ${abs === 1 ? 'minuut' : 'minuten'} te kort.`
      : `Your estimate was ${abs} ${abs === 1 ? 'minute' : 'minutes'} too short.`;
  }
  return lang === 'nl'
    ? `Je schatte ${abs} ${abs === 1 ? 'minuut' : 'minuten'} te lang.`
    : `Your estimate was ${abs} ${abs === 1 ? 'minute' : 'minutes'} too long.`;
}

/**
 * Original Spoor-dle scoring rules (from original HomeView & App):
 * - Within ±5 minutes of real NS time -> 1,000 pts
 * - Short trips softened with minimum 45-minute base
 * - Optional hint deducts 100 pts (floor at 0)
 */
export function calculateTimeScore(
  guessMinutes: number,
  realTime: number,
  hintUsed = false
): { timeScore: number; diff: number; isPerfect: boolean } {
  const diff = Math.abs(Math.round(guessMinutes) - Math.round(realTime));
  const isPerfect = diff <= 5;
  let rawScore: number;

  if (isPerfect) {
    rawScore = MAX_TIME_SCORE;
  } else {
    const effectiveBase = Math.max(realTime, 45);
    const excessDiff = diff - 5;
    // Smooth proportional decay anchored to effectiveBase (min 45m)
    const ratio = excessDiff / (effectiveBase * 0.65);
    rawScore = Math.max(0, Math.round(MAX_TIME_SCORE * Math.exp(-ratio)));
  }

  const timeScore = hintUsed ? Math.max(0, rawScore - HINT_PENALTY) : rawScore;
  return { timeScore, diff, isPerfect };
}

export function checkTransferGuess(guessRaw: string, validTransfers: readonly string[]): boolean {
  const guess = cleanStationName(guessRaw).toLowerCase();
  if (!guess || validTransfers.length === 0) return false;
  return validTransfers.some((st) => {
    const clean = cleanStationName(st).toLowerCase();
    if (clean === guess) return true;
    const aliases = STATION_ALIASES[clean];
    return Boolean(aliases && aliases.includes(guess));
  });
}

export function getScoreTier(
  timeScore: number,
  lang: Lang = 'nl'
): { tone: 'emerald' | 'amber' | 'red'; label: string; emoji: string } {
  if (timeScore >= 800) {
    return {
      tone: 'emerald',
      label: lang === 'nl' ? 'Uitstekend' : 'Excellent',
      emoji: '🟩',
    };
  }
  if (timeScore >= 450) {
    return {
      tone: 'amber',
      label: lang === 'nl' ? 'In de buurt' : 'Close',
      emoji: '🟨',
    };
  }
  return {
    tone: 'red',
    label: lang === 'nl' ? 'Flink ernaast' : 'Off track',
    emoji: '🟥',
  };
}

export function getPerformanceRank(
  pct: number,
  lang: Lang = 'nl'
): { title: string; subtitle: string } {
  if (pct >= 90) {
    return lang === 'nl'
      ? {
          title: 'Hoofdconducteur',
          subtitle: 'Indrukwekkend — jij kent de NS-dienstregeling uit je hoofd!',
        }
      : {
          title: 'Chief Conductor',
          subtitle: 'Outstanding — you know the Dutch NS timetable inside out!',
        };
  }
  if (pct >= 75) {
    return lang === 'nl'
      ? {
          title: 'Intercity-expert',
          subtitle: 'Sterke ritten met scherpe reistijdinschattingen door heel Nederland.',
        }
      : {
          title: 'Intercity Expert',
          subtitle: 'Sharp travel-time estimates across the Dutch railway network.',
        };
  }
  if (pct >= 55) {
    return lang === 'nl'
      ? {
          title: 'Vaste forens',
          subtitle: 'Goed gevoel voor afstanden en overstapstations op het Nederlandse spoor.',
        }
      : {
          title: 'Daily Commuter',
          subtitle: 'Solid intuition for Dutch rail distances and major transfer hubs.',
        };
  }
  if (pct >= 35) {
    return lang === 'nl'
      ? {
          title: 'Daluren-reiziger',
          subtitle: 'Een paar mooie treffers — met wat oefening zit je er zo binnen 5 minuten naast.',
        }
      : {
          title: 'Off-Peak Traveler',
          subtitle: 'A few nice hits — a little practice will dial in those transfer times.',
        };
  }
  return lang === 'nl'
    ? {
        title: 'Spoorzoeker',
        subtitle: 'De Nederlandse dienstregeling had vandaag een paar verrassingen in petto.',
      }
    : {
        title: 'Track Explorer',
        subtitle: 'The Dutch railway timetable had a few surprises in store today.',
      };
}

export function getRouteHintText(route: RouteItem, lang: Lang = 'nl'): string {
  const transferCount = route.overstappen ? route.overstappen.length : 0;
  const products = Array.from(
    new Set(
      (route.details ?? [])
        .filter((d) => d.type === 'rit' && d.product)
        .map((d) => d.product as string)
    )
  );
  const productLabel =
    products.length > 0 ? products.join(' + ') : lang === 'nl' ? 'NS-trein' : 'NS train';

  if (transferCount === 0) {
    return lang === 'nl'
      ? `Rechtstreekse rit (${productLabel}) — geen overstap nodig.`
      : `Direct train (${productLabel}) — no transfer required.`;
  }
  if (transferCount === 1) {
    return lang === 'nl'
      ? `1 overstap · Treinsoort: ${productLabel}.`
      : `1 transfer · Train types: ${productLabel}.`;
  }
  return lang === 'nl'
    ? `${transferCount} overstappen · Treinsoorten: ${productLabel}.`
    : `${transferCount} transfers · Train types: ${productLabel}.`;
}

// Precomputed station list & coordinates lookup across all 2,500 NS routes
let cachedStations: string[] | null = null;
let cachedCoordMap: Map<string, [number, number]> | null = null;

function ensureCaches(allRoutes: readonly RouteItem[] = SPOORDLE_ROUTES): void {
  if (cachedStations && cachedCoordMap && allRoutes === SPOORDLE_ROUTES) return;

  const stationSet = new Set<string>();
  const coords = new Map<string, [number, number]>();

  for (const r of allRoutes) {
    const start = cleanStationName(r.vertrek);
    const end = cleanStationName(r.aankomst);
    stationSet.add(start);
    stationSet.add(end);
    if (r.coords?.[0]) coords.set(start.toLowerCase(), r.coords[0]);
    if (r.coords?.[1]) coords.set(end.toLowerCase(), r.coords[1]);
    if (r.overstappen) {
      for (const tr of r.overstappen) {
        stationSet.add(cleanStationName(tr));
      }
    }
  }

  if (allRoutes === SPOORDLE_ROUTES) {
    cachedStations = Array.from(stationSet).sort((a, b) => a.localeCompare(b, 'nl'));
    cachedCoordMap = coords;
  }
}

export function getAllStations(allRoutes: readonly RouteItem[] = SPOORDLE_ROUTES): string[] {
  if (allRoutes === SPOORDLE_ROUTES) {
    ensureCaches(SPOORDLE_ROUTES);
    return cachedStations!;
  }
  const stationSet = new Set<string>();
  for (const r of allRoutes) {
    stationSet.add(cleanStationName(r.vertrek));
    stationSet.add(cleanStationName(r.aankomst));
    for (const tr of r.overstappen ?? []) stationSet.add(cleanStationName(tr));
  }
  return Array.from(stationSet).sort((a, b) => a.localeCompare(b, 'nl'));
}

export function getStationCoords(
  stationName: string,
  allRoutes: readonly RouteItem[] = SPOORDLE_ROUTES
): [number, number] | null {
  const key = cleanStationName(stationName).toLowerCase();
  if (allRoutes === SPOORDLE_ROUTES) {
    ensureCaches(SPOORDLE_ROUTES);
    return cachedCoordMap!.get(key) ?? null;
  }
  for (const r of allRoutes) {
    if (cleanStationName(r.vertrek).toLowerCase() === key && r.coords?.[0]) return r.coords[0];
    if (cleanStationName(r.aankomst).toLowerCase() === key && r.coords?.[1]) return r.coords[1];
  }
  return null;
}

export function filterPracticeRoutes(
  allRoutes: readonly RouteItem[],
  filter: PracticeFilter,
  difficulty: PracticeDifficulty
): RouteItem[] {
  return allRoutes.filter((r) => {
    const hasTransfer = r.overstappen && r.overstappen.length > 0;
    if (filter === 'direct' && hasTransfer) return false;
    if (filter === 'transfer' && !hasTransfer) return false;

    if (difficulty === 'major') {
      const a = cleanStationName(r.vertrek).toLowerCase();
      const b = cleanStationName(r.aankomst).toLowerCase();
      if (!MAJOR_NS_STATIONS.has(a) || !MAJOR_NS_STATIONS.has(b)) return false;
    } else if (difficulty === 'short') {
      if (r.reistijd > 45) return false;
    } else if (difficulty === 'long') {
      if (r.reistijd < 90) return false;
    }
    return true;
  });
}

export function getMaxScoreForRoutes(routes: readonly RouteItem[]): number {
  return routes.reduce(
    (sum, r) => sum + MAX_TIME_SCORE + (r.overstappen && r.overstappen.length > 0 ? BONUS_SCORE : 0),
    0
  );
}

export const SPOORDLE_START_DATE = new Date('2026-08-14T00:00:00');

/**
 * Exact spoordle.nl day number since Dag #1 (14-08-2026, local time).
 */
export function getDayNumber(referenceDate: Date | string = new Date()): number {
  const now =
    typeof referenceDate === 'string'
      ? new Date(`${referenceDate}T00:00:00`)
      : referenceDate;
  const diffTime = now.getTime() - SPOORDLE_START_DATE.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 1;
}

/**
 * Exact spoordle.nl seed format: DD-MM-JJJJ with leading zeros (e.g. "14-08-2026" for Day #1).
 */
export function getDateStringForDay(dayNum: number): string {
  const date = new Date(SPOORDLE_START_DATE.getTime());
  date.setDate(date.getDate() + (dayNum - 1));
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Returns ISO YYYY-MM-DD date string for a given Spoor-dle day number.
 */
export function getIsoDateForDay(dayNum: number): string {
  const date = new Date(SPOORDLE_START_DATE.getTime());
  date.setDate(date.getDate() + (dayNum - 1));
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

const SHORT_MONTHS_NL = [
  'jan',
  'feb',
  'mrt',
  'apr',
  'mei',
  'jun',
  'jul',
  'aug',
  'sep',
  'okt',
  'nov',
  'dec',
];
const SHORT_MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatShortDateForDay(dayNum: number, lang: Lang = 'nl'): string {
  const date = new Date(SPOORDLE_START_DATE.getTime());
  date.setDate(date.getDate() + (dayNum - 1));
  const months = lang === 'nl' ? SHORT_MONTHS_NL : SHORT_MONTHS_EN;
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Exact spoordle.nl string-hash + LCG + draw-without-replacement (splice) generator.
 */
export function generateRoutesFromLcgSeed(
  seedStr: string,
  count = DAILY_ROUNDS,
  allRoutes: readonly RouteItem[] = SPOORDLE_ROUTES
): RouteItem[] {
  if (!allRoutes.length) return [];

  // 1. Seed-string omzetten naar 32-bit hash (exact spoordle.nl)
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }

  // 2. Deterministische LCG-generator (exact spoordle.nl)
  const m = 0x80000000;
  const a = 1103515245;
  const c = 12345;
  let state = Math.abs(hash) || 1;
  function nextInt(): number {
    state = (a * state + c) % m;
    return state;
  }

  // 3. Unieke routes trekken zonder terugleggen (splice)
  const selected: RouteItem[] = [];
  const tempRoutes = [...allRoutes];
  const drawCount = Math.min(count, tempRoutes.length);
  for (let i = 0; i < drawCount; i++) {
    const index = nextInt() % tempRoutes.length;
    selected.push(tempRoutes[index]);
    tempRoutes.splice(index, 1);
  }
  return selected;
}

/**
 * Exact spoordle.nl daily route generator: produces identical 5 routes for every dayNum.
 */
export function generateDailyRoutes(
  dayNum: number,
  allRoutes: readonly RouteItem[] = SPOORDLE_ROUTES
): RouteItem[] {
  return generateRoutesFromLcgSeed(getDateStringForDay(dayNum), DAILY_ROUNDS, allRoutes);
}

/**
 * Generates Spoor-dle routes for a seed.
 * - For ISO daily/archive date seeds (YYYY-MM-DD) on the full 2,500-route dataset,
 *   uses the exact spoordle.nl DD-MM-YYYY hash + LCG + splice algorithm so daily
 *   challenges match spoordle.nl 1-to-1.
 * - For practice/survival/challenge seeds, uses the same LCG or seeded RNG on the filtered pool.
 */
export function generateSpoordleRoutes(
  seed: string,
  count = DAILY_ROUNDS,
  pool: readonly RouteItem[] = SPOORDLE_ROUTES
): RouteItem[] {
  const usable = pool.length > 0 ? pool : SPOORDLE_ROUTES;

  if (/^\d{4}-\d{2}-\d{2}$/.test(seed)) {
    const [yyyy, mm, dd] = seed.split('-');
    const ddMmYyyy = `${dd}-${mm}-${yyyy}`;
    return generateRoutesFromLcgSeed(ddMmYyyy, count, usable);
  }

  if (seed.startsWith('challenge:')) {
    return generateRoutesFromLcgSeed(seed.slice('challenge:'.length), count, usable);
  }

  const rng = createSeededRng(`spoordle-practice:${seed}`);
  const tempRoutes = [...usable];
  const picked: RouteItem[] = [];
  const drawCount = Math.min(count, tempRoutes.length);
  for (let i = 0; i < drawCount; i++) {
    const idx = Math.floor(rng() * tempRoutes.length);
    picked.push(tempRoutes[idx]);
    tempRoutes.splice(idx, 1);
  }
  return picked;
}

export function getRouteComposition(routes: readonly RouteItem[]): {
  directCount: number;
  transferCount: number;
  maxScore: number;
} {
  let directCount = 0;
  let transferCount = 0;
  for (const r of routes) {
    if (r.overstappen && r.overstappen.length > 0) transferCount += 1;
    else directCount += 1;
  }
  return {
    directCount,
    transferCount,
    maxScore: getMaxScoreForRoutes(routes),
  };
}

export function buildSpoordleShareText(params: {
  modeLabel: string;
  scores: readonly SpoordleRoundScore[];
  maxScore: number;
  lang?: Lang;
  dayNum?: number;
  challengeUrl?: string;
  shareUrl?: string;
}): string {
  const lang = params.lang ?? 'nl';
  const total = params.scores.reduce((s, r) => s + r.timeScore + r.bonusScore, 0);
  const pct =
    params.maxScore > 0 ? Math.min(100, Math.round((total / params.maxScore) * 100)) : 0;
  const emojiStrip = params.scores.map((r) => getScoreTier(r.timeScore, lang).emoji).join('');
  const rows = params.scores.map((r, i) => {
    const tier = getScoreTier(r.timeScore, lang);
    const diff = Math.abs(r.guess - r.realTime);
    const bonusIcon = r.hadTransfer ? (r.bonusScore > 0 ? ' 🚉+250' : ' ⬜') : '';
    const hintTag = r.hintUsed ? ' 💡' : '';
    return `R${i + 1} ${tier.emoji} ±${diff}m${bonusIcon}${hintTag} (${r.timeScore + r.bonusScore})`;
  });
  const header = params.dayNum
    ? `🚆 Spoor-dle #${params.dayNum} (${params.modeLabel}) — dailyglobe.nl`
    : `🚆 Spoor-dle (${params.modeLabel}) — dailyglobe.nl`;
  const unit = lang === 'nl' ? 'pt' : 'pts';
  const lines = [
    header,
    `${emojiStrip} ${total.toLocaleString('nl-NL')} / ${params.maxScore.toLocaleString('nl-NL')} ${unit} (${pct}%)`,
    ...rows,
  ];
  if (params.challengeUrl) {
    lines.push(
      lang === 'nl'
        ? `Versla mijn score op dezelfde 5 ritten: ${params.challengeUrl}`
        : `Beat my score on the same 5 routes: ${params.challengeUrl}`
    );
  } else {
    lines.push(params.shareUrl ?? 'https://dailyglobe.nl/spoor-dle');
  }
  return lines.join('\n');
}
