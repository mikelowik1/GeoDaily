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

/**
 * Deterministically picks `count` unique NS routes from the authentic 2,500-route dataset.
 * For 5-round daily sessions, guarantees at least 1 direct train and at least 2 transfer trains.
 */
export function generateSpoordleRoutes(
  seed: string,
  count = DAILY_ROUNDS,
  pool: readonly RouteItem[] = SPOORDLE_ROUTES
): RouteItem[] {
  const usable = pool.length > 0 ? pool : SPOORDLE_ROUTES;
  const rng = createSeededRng(`spoordle-orig:${seed}`);
  const picked: RouteItem[] = [];
  const usedPairs = new Set<string>();

  const directPool = usable.filter((r) => !r.overstappen || r.overstappen.length === 0);
  const transferPool = usable.filter((r) => r.overstappen && r.overstappen.length > 0);

  const tryAdd = (source: readonly RouteItem[]): boolean => {
    if (source.length === 0) return false;
    for (let t = 0; t < 40; t++) {
      const candidate = source[Math.floor(rng() * source.length)];
      const key = [
        cleanStationName(candidate.vertrek).toLowerCase(),
        cleanStationName(candidate.aankomst).toLowerCase(),
      ]
        .sort()
        .join('::');
      if (!usedPairs.has(key)) {
        usedPairs.add(key);
        picked.push(candidate);
        return true;
      }
    }
    return false;
  };

  if (count >= 5 && directPool.length > 0 && transferPool.length > 0) {
    // Classic Spoor-dle daily balance: 1 guaranteed direct + 3 transfer + 1 wild
    tryAdd(directPool);
    tryAdd(transferPool);
    tryAdd(transferPool);
    tryAdd(transferPool);
    tryAdd(usable);
    // Deterministic Fisher-Yates shuffle so the direct train isn't always round 1
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
  } else {
    while (picked.length < count) {
      if (!tryAdd(usable)) break;
    }
  }

  return picked;
}

export function buildSpoordleShareText(params: {
  modeLabel: string;
  scores: readonly SpoordleRoundScore[];
  maxScore: number;
  lang?: Lang;
}): string {
  const lang = params.lang ?? 'nl';
  const total = params.scores.reduce((s, r) => s + r.timeScore + r.bonusScore, 0);
  const rows = params.scores.map((r, i) => {
    const tier = getScoreTier(r.timeScore, lang);
    const diff = Math.abs(r.guess - r.realTime);
    const bonusIcon = r.hadTransfer ? (r.bonusScore > 0 ? ' 🚉+250' : ' ⬜') : '';
    const hintTag = r.hintUsed ? ' 💡' : '';
    return `R${i + 1} ${tier.emoji} ±${diff}m${bonusIcon}${hintTag} (${r.timeScore + r.bonusScore})`;
  });
  return [
    `🚆 Spoor-dle (${params.modeLabel})`,
    `Score: ${total.toLocaleString('nl-NL')} / ${params.maxScore.toLocaleString('nl-NL')} pt`,
    ...rows,
  ].join('\n');
}
