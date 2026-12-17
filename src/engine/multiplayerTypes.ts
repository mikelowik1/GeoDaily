import { GAMES_CATALOG, GameId, Lang, getGameName } from '../data/i18n';
import { createSeededRng, shuffleSeeded } from './geoMath';
import { RegionFilter } from './hubHelpers';

export type MultiplayerMode = 'async' | 'live';

// All 20 games are supported in Friends challenges, Party Mix & Custom Playlists
export type MultiplayerGameId = GameId;

// IMPORTANT: Preserve existing index order (0..19) for compact v3/v4 URL token compatibility
export const MULTIPLAYER_GAME_IDS: readonly MultiplayerGameId[] = [
  'spoordle',
  'landmarks',
  'nlwater',
  'nlprovinces',
  'pinpointer',
  'silhouette',
  'flagreveal',
  'physicalatlas',
  'antipode',
  'climatedetective',
  'coordduel',
  'heatmap',
  'borderroute',
  'geogrid',
  'capitaldeduction',
  'higherlower',
  'neighborrush',
  'distanceduel',
  'capitalsprint',
  'stationpinpointer',
];

// Subset with single-round live multiplayer submission widgets
export const LIVE_SINGLE_ROUND_GAME_IDS: readonly MultiplayerGameId[] = [
  'spoordle',
  'landmarks',
  'nlwater',
  'nlprovinces',
  'pinpointer',
  'silhouette',
  'flagreveal',
  'physicalatlas',
  'antipode',
  'climatedetective',
  'coordduel',
];

const CHALLENGE_COLOR_PALETTE = [
  '#003082',
  '#0D9488',
  '#D97706',
  '#BE123C',
  '#4F46E5',
  '#047857',
] as const;

export const MAX_GROUP_CHAIN_ENTRIES = 8;

export type MatchGameSelection = GameId | 'party_mix';
export type MatchStatus = 'waiting' | 'active' | 'finished';
export type RoundPhase = 'playing' | 'reveal';

export interface MatchConfig {
  gameSelection: MatchGameSelection;
  roundCount: 3 | 5 | 10;
  timerSeconds: 0 | 15 | 30 | 60;
  region: RegionFilter;
}

export interface MatchParticipant {
  userId: string;
  displayName: string;
  avatarColor: string;
  totalScore: number;
  completedRounds: number;
  online?: boolean;
}

export interface RoundSubmission {
  roundIndex: number;
  userId: string;
  displayName: string;
  avatarColor: string;
  guessPayload: {
    // Spoor-dle payload
    guessedMinutes?: number;
    transferStationId?: string | null;
    transferBonus?: number;
    // Map pin games payload (Pinpointer, Physical Atlas, Antipode, NL Wateren)
    pinLat?: number;
    pinLon?: number;
    distanceKm?: number;
    // Country / Climate / Coord guess games payload
    guessesCount?: number;
    solved?: boolean;
    label?: string;
  };
  score: number;
  timeTakenMs: number;
}

export interface MatchRoundDescriptor {
  roundIndex: number;
  gameId: MultiplayerGameId;
  roundSeed: string;
}

export interface MatchRecord {
  id: string;
  joinCode: string;
  hostId: string;
  mode: MultiplayerMode;
  seed: string;
  config: MatchConfig;
  status: MatchStatus;
  currentRound: number;
  roundPhase: RoundPhase;
  roundStartedAt: number | null;
  createdAt: number;
  expiresAt: number;
  participants: MatchParticipant[];
  submissions: RoundSubmission[];
  rounds: MatchRoundDescriptor[];
}

export interface LeagueMemberScore {
  userId: string;
  displayName: string;
  avatarColor: string;
  dailyScores: Record<string, Record<string, number>>; // date -> gameId -> score
}

export interface PrivateLeague {
  id: string;
  inviteCode: string;
  name: string;
  createdAt: number;
  hostId: string;
  members: LeagueMemberScore[];
}

export function isMultiplayerGameId(id: string): id is MultiplayerGameId {
  return (MULTIPLAYER_GAME_IDS as readonly string[]).includes(id);
}

export function buildMatchRounds(seed: string, config: MatchConfig): MatchRoundDescriptor[] {
  const rounds: MatchRoundDescriptor[] = [];

  for (let i = 0; i < config.roundCount; i++) {
    let gameId: MultiplayerGameId = 'spoordle';
    if (config.gameSelection === 'party_mix') {
      gameId = LIVE_SINGLE_ROUND_GAME_IDS[i % LIVE_SINGLE_ROUND_GAME_IDS.length];
    } else if ((LIVE_SINGLE_ROUND_GAME_IDS as readonly string[]).includes(config.gameSelection)) {
      gameId = config.gameSelection as MultiplayerGameId;
    } else {
      gameId = 'silhouette';
    }
    rounds.push({
      roundIndex: i,
      gameId,
      roundSeed: `${seed}:r${i}`,
    });
  }
  return rounds;
}

// ---------------------------------------------------------------------------
// SHARED PARTICIPANT ENTRIES (1-ON-1 DUELS & GROUP LEADERBOARD CHAINS <= 8)
// ---------------------------------------------------------------------------

export interface ChallengeParticipantEntry {
  name: string;
  color: string;
  score: number;
  maxScore: number;
  roundScores?: number[];
}

export function getChallengeEntries(item: {
  hostName: string;
  hostColor: string;
  hostScore?: number;
  hostMaxScore?: number;
  hostRoundScores?: number[];
  entries?: ChallengeParticipantEntry[];
}): ChallengeParticipantEntry[] {
  if (Array.isArray(item.entries) && item.entries.length > 0) {
    return item.entries.slice(0, MAX_GROUP_CHAIN_ENTRIES);
  }
  if (typeof item.hostScore === 'number' && Number.isFinite(item.hostScore)) {
    return [
      {
        name: item.hostName || 'Vriend',
        color: item.hostColor || '#003082',
        score: item.hostScore,
        maxScore:
          typeof item.hostMaxScore === 'number' && item.hostMaxScore > 0
            ? item.hostMaxScore
            : Math.max(1000, item.hostScore),
        roundScores: item.hostRoundScores,
      },
    ];
  }
  return [];
}

/**
 * Appends a player's score to a group leaderboard chain, deduplicating by normalized
 * display name (keeping the newer/higher attempt), sorting descending, and capping at 8 players.
 */
export function appendChallengeEntry(
  existing: ChallengeParticipantEntry[],
  next: ChallengeParticipantEntry,
  maxEntries = MAX_GROUP_CHAIN_ENTRIES
): ChallengeParticipantEntry[] {
  const cleanName = (next.name.trim() || 'Explorer').slice(0, 24);
  const key = cleanName.toLowerCase();
  const sanitizedNext: ChallengeParticipantEntry = {
    name: cleanName,
    color: next.color || '#003082',
    score: Math.max(0, Math.round(next.score)),
    maxScore: Math.max(1, Math.round(next.maxScore)),
    roundScores: next.roundScores?.map((s) => Math.max(0, Math.round(s))),
  };

  const filtered = existing.filter((e) => e.name.trim().toLowerCase() !== key);
  const combined = [...filtered, sanitizedNext];
  combined.sort((a, b) => b.score - a.score);
  return combined.slice(0, maxEntries);
}

// ---------------------------------------------------------------------------
// COMPACT BASE64URL ENCODING HELPERS
// ---------------------------------------------------------------------------

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(token.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodeColorCompact(hex: string): number | string {
  const upper = hex.trim().toUpperCase();
  const idx = CHALLENGE_COLOR_PALETTE.findIndex((c) => c.toUpperCase() === upper);
  return idx >= 0 ? idx : hex.slice(0, 9);
}

function decodeColorCompact(val: unknown): string {
  if (typeof val === 'number' && val >= 0 && val < CHALLENGE_COLOR_PALETTE.length) {
    return CHALLENGE_COLOR_PALETTE[val];
  }
  if (typeof val === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
    return val.trim();
  }
  return '#003082';
}

function encodeRegionCompact(region: RegionFilter): 'W' | 'E' | 'N' {
  if (region === 'Europe') return 'E';
  if (region === 'Netherlands') return 'N';
  return 'W';
}

function decodeRegionCompact(val: unknown): RegionFilter {
  if (val === 'E' || val === 'Europe') return 'Europe';
  if (val === 'N' || val === 'Netherlands') return 'Netherlands';
  return 'World';
}

function encodeGameCompact(sel: MatchGameSelection): number | string {
  if (sel === 'party_mix') return 'P';
  const idx = MULTIPLAYER_GAME_IDS.indexOf(sel);
  return idx >= 0 ? idx : sel;
}

function decodeGameCompact(val: unknown): MatchGameSelection | null {
  if (val === 'P' || val === 'party_mix') return 'party_mix';
  if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < MULTIPLAYER_GAME_IDS.length) {
    return MULTIPLAYER_GAME_IDS[val];
  }
  if (typeof val === 'string' && GAMES_CATALOG.some((g) => g.id === val)) {
    return val as GameId;
  }
  return null;
}

function encodeEntriesCompact(
  entries: ChallengeParticipantEntry[],
  hostName: string,
  hostColor: string,
  omitSingleRoundScores: boolean
): unknown {
  if (entries.length === 0) {
    return [hostName.slice(0, 24), encodeColorCompact(hostColor)];
  }
  return entries.slice(0, MAX_GROUP_CHAIN_ENTRIES).map((e) => {
    const includeRounds =
      Array.isArray(e.roundScores) &&
      e.roundScores.length > 0 &&
      !(omitSingleRoundScores && e.roundScores.length === 1);
    return includeRounds
      ? [e.name.slice(0, 24), encodeColorCompact(e.color), e.score, e.maxScore, e.roundScores]
      : [e.name.slice(0, 24), encodeColorCompact(e.color), e.score, e.maxScore];
  });
}

function decodeEntriesCompact(
  rawField: unknown,
  singleRoundScoreFallback: boolean
): {
  hostName: string;
  hostColor: string;
  entries: ChallengeParticipantEntry[];
} {
  if (!Array.isArray(rawField) || rawField.length === 0) {
    return { hostName: 'Vriend', hostColor: '#003082', entries: [] };
  }

  // Unplayed host tuple: [hostName, colorCode]
  if (typeof rawField[0] === 'string') {
    const hostName = rawField[0].trim().slice(0, 24) || 'Vriend';
    const hostColor = decodeColorCompact(rawField[1]);
    return { hostName, hostColor, entries: [] };
  }

  // Played participant tuples: [[name, colorCode, score, maxScore, roundScores?], ...]
  const entries: ChallengeParticipantEntry[] = [];
  for (const item of rawField) {
    if (!Array.isArray(item) || typeof item[0] !== 'string') continue;
    const score = typeof item[2] === 'number' && Number.isFinite(item[2]) ? Math.round(item[2]) : null;
    if (score === null) continue;
    const maxScore =
      typeof item[3] === 'number' && Number.isFinite(item[3]) && item[3] > 0
        ? Math.round(item[3])
        : Math.max(1000, score);
    const roundScores = Array.isArray(item[4])
      ? item[4].filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
      : singleRoundScoreFallback
        ? [score]
        : undefined;
    entries.push({
      name: item[0].trim().slice(0, 24) || 'Vriend',
      color: decodeColorCompact(item[1]),
      score,
      maxScore,
      roundScores,
    });
    if (entries.length >= MAX_GROUP_CHAIN_ENTRIES) break;
  }

  const primary = entries[0];
  return {
    hostName: primary?.name ?? 'Vriend',
    hostColor: primary?.color ?? '#003082',
    entries,
  };
}

// ---------------------------------------------------------------------------
// 100% STATIC URL-ENCODED FRIEND CHALLENGES (ALL 20 GAMES + PARTY MIX)
// Compact v3 codec (?c=...) + full legacy v1 (?challenge=...) decode support
// ---------------------------------------------------------------------------

export interface StaticChallengeRoundSpec {
  gameId: GameId;
  seed: string;
}

export interface StaticFriendChallenge {
  v: 1 | 3;
  seed: string;
  gameSelection: MatchGameSelection;
  roundCount: 1 | 3 | 5;
  region: RegionFilter;
  hardMode?: boolean;
  exactSeed?: boolean;
  hostName: string;
  hostColor: string;
  hostScore?: number;
  hostMaxScore?: number;
  hostRoundScores?: number[];
  /** Optional ranked leaderboard entries for group chains (1 entry = 1v1 duel, 2..8 = group chain). */
  entries?: ChallengeParticipantEntry[];
}

export function encodeStaticChallenge(challenge: StaticFriendChallenge): string {
  const entries = getChallengeEntries(challenge);
  const flags = (challenge.hardMode ? 1 : 0) | (challenge.exactSeed ? 2 : 0);
  const compact = [
    3,
    challenge.seed.slice(0, 48),
    encodeGameCompact(challenge.gameSelection),
    challenge.roundCount,
    encodeRegionCompact(challenge.region),
    flags,
    encodeEntriesCompact(entries, challenge.hostName, challenge.hostColor, challenge.roundCount === 1),
  ];
  return toBase64Url(JSON.stringify(compact));
}

export function decodeStaticChallenge(token: string): StaticFriendChallenge | null {
  try {
    const raw = JSON.parse(fromBase64Url(token.trim())) as unknown;

    // Compact v3 positional array format
    if (Array.isArray(raw) && raw[0] === 3) {
      if (typeof raw[1] !== 'string' || !raw[1].trim()) return null;
      const gameSelection = decodeGameCompact(raw[2]);
      if (!gameSelection) return null;
      const roundCount: 1 | 3 | 5 = raw[3] === 1 || raw[3] === 3 || raw[3] === 5 ? raw[3] : 3;
      const region = decodeRegionCompact(raw[4]);
      const flags = typeof raw[5] === 'number' ? raw[5] : 0;
      const hardMode = (flags & 1) !== 0 ? true : undefined;
      const exactSeed = (flags & 2) !== 0 ? true : undefined;

      const { hostName, hostColor, entries } = decodeEntriesCompact(raw[6], roundCount === 1);
      const top = entries[0];

      return {
        v: 3,
        seed: raw[1].slice(0, 48),
        gameSelection,
        roundCount,
        region,
        hardMode,
        exactSeed,
        hostName,
        hostColor,
        hostScore: top?.score,
        hostMaxScore: top?.maxScore,
        hostRoundScores: top?.roundScores,
        entries: entries.length > 0 ? entries : undefined,
      };
    }

    // Legacy v1 object format (100% backwards compatible)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (obj.v !== 1 || typeof obj.s !== 'string' || typeof obj.g !== 'string') {
      return null;
    }
    const validSelection =
      obj.g === 'party_mix' || GAMES_CATALOG.some((g) => g.id === obj.g);
    if (!validSelection) return null;

    const roundCount = obj.n === 1 || obj.n === 3 || obj.n === 5 ? obj.n : 3;
    const region = decodeRegionCompact(obj.r);
    const hostName = typeof obj.h === 'string' && obj.h.trim() ? obj.h.trim().slice(0, 24) : 'Vriend';
    const hostColor = typeof obj.c === 'string' ? obj.c : '#003082';
    const hostScore = typeof obj.sc === 'number' && Number.isFinite(obj.sc) ? obj.sc : undefined;
    const hostMaxScore = typeof obj.mx === 'number' && Number.isFinite(obj.mx) ? obj.mx : undefined;
    const hostRoundScores = Array.isArray(obj.rs)
      ? obj.rs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
      : undefined;

    return {
      v: 1,
      seed: obj.s.slice(0, 48),
      gameSelection: obj.g as MatchGameSelection,
      roundCount,
      region,
      hardMode: obj.hm === 1 || obj.hm === true ? true : undefined,
      exactSeed: obj.es === 1 || obj.es === true ? true : undefined,
      hostName,
      hostColor,
      hostScore,
      hostMaxScore,
      hostRoundScores,
      entries:
        typeof hostScore === 'number'
          ? [
              {
                name: hostName,
                color: hostColor,
                score: hostScore,
                maxScore: hostMaxScore ?? Math.max(1000, hostScore),
                roundScores: hostRoundScores,
              },
            ]
          : undefined,
    };
  } catch {
    return null;
  }
}

export function buildStaticChallengeRounds(
  seed: string,
  selection: MatchGameSelection,
  roundCount: 1 | 3 | 5,
  exactSeed = false
): StaticChallengeRoundSpec[] {
  if (selection !== 'party_mix') {
    if (exactSeed && roundCount === 1) {
      return [{ gameId: selection, seed }];
    }
    return Array.from({ length: roundCount }, (_, idx) => ({
      gameId: selection,
      seed: `${seed}-r${idx + 1}`,
    }));
  }
  const rng = createSeededRng(`static-party:${seed}`);
  const picked = shuffleSeeded([...MULTIPLAYER_GAME_IDS], rng).slice(0, roundCount);
  return picked.map((gameId, idx) => ({
    gameId,
    seed: `${seed}-p${idx + 1}`,
  }));
}

export function buildStaticChallengeUrl(
  challenge: StaticFriendChallenge,
  origin = 'https://dailyglobe.nl'
): string {
  const token = encodeStaticChallenge(challenge);
  const base = origin.replace(/\/+$/, '');
  return `${base}/?c=${encodeURIComponent(token)}`;
}

// ---------------------------------------------------------------------------
// 100% STATIC URL-ENCODED CUSTOM MULTI-GAME PLAYLISTS (2..10 GAMES)
// Compact v4 codec (?p=...) + full legacy v2 (?playlist=...) decode support
// ---------------------------------------------------------------------------

export interface CustomPlaylistChallenge {
  v: 2 | 4;
  title: string;
  seed: string;
  games: GameId[];
  region: RegionFilter;
  hardMode: boolean;
  /** When true, every game in the playlist uses `seed` verbatim (e.g. exact-date Mini Daily 5). */
  exactSeed?: boolean;
  hostName: string;
  hostColor: string;
  hostScore?: number;
  hostMaxScore?: number;
  hostRoundScores?: number[];
  entries?: ChallengeParticipantEntry[];
}

export interface PlaylistPreset {
  id: string;
  titleEn: string;
  titleNl: string;
  descEn: string;
  descNl: string;
  region: RegionFilter;
  hardMode: boolean;
  games: GameId[];
}

export const CURATED_PLAYLIST_PRESETS: readonly PlaylistPreset[] = [
  {
    id: 'nl-complete',
    titleEn: 'Netherlands Complete',
    titleNl: 'Nederland Compleet',
    descEn: 'Spoor-dle, NL Provinces, NL Waters & NS Stations.',
    descNl: 'Spoor-dle, NL Provincies, NL Wateren & NS Stations.',
    region: 'Netherlands',
    hardMode: false,
    games: ['spoordle', 'nlprovinces', 'nlwater', 'stationpinpointer'],
  },
  {
    id: 'world-maps-pro',
    titleEn: 'World Maps Pro',
    titleNl: 'Wereldkaarten Pro',
    descEn: 'Landmarks, Map Pinpointer, Physical Atlas & Antipode.',
    descNl: 'Wereldwonderen, Kaartprikker, Fysische Atlas & Tegenvoeter.',
    region: 'World',
    hardMode: false,
    games: ['landmarks', 'pinpointer', 'physicalatlas', 'antipode'],
  },
  {
    id: 'quick-duel-3',
    titleEn: 'Quick 3-Game Duel',
    titleNl: 'Snelle 3-Spellen Duel',
    descEn: 'Silhouette, Flag Reveal & World Landmarks.',
    descNl: 'Omtrek-Raadspel, Vlag Onthullen & Wereldwonderen.',
    region: 'World',
    hardMode: false,
    games: ['silhouette', 'flagreveal', 'landmarks'],
  },
  {
    id: 'classroom-mix',
    titleEn: 'Classroom Geography Mix',
    titleNl: 'Klaslokaal Aardrijkskunde Mix',
    descEn: 'Climate Detective, Physical Atlas, Coord Duel, Landmarks & Higher/Lower.',
    descNl: 'Klimaatdetective, Fysische Atlas, Breedte/Lengtegraad, Wereldwonderen & Hoger/Lager.',
    region: 'World',
    hardMode: false,
    games: ['climatedetective', 'physicalatlas', 'coordduel', 'landmarks', 'higherlower'],
  },
];

export function encodeCustomPlaylist(playlist: CustomPlaylistChallenge): string {
  const validGames = playlist.games
    .filter((gid) => GAMES_CATALOG.some((g) => g.id === gid))
    .slice(0, 10);
  const gameCodes = validGames.map((gid) => encodeGameCompact(gid));
  const entries = getChallengeEntries(playlist);
  const flags = (playlist.hardMode ? 1 : 0) | (playlist.exactSeed ? 2 : 0);

  const compact = [
    4,
    playlist.title.trim().slice(0, 48),
    playlist.seed.slice(0, 48),
    gameCodes,
    encodeRegionCompact(playlist.region),
    flags,
    encodeEntriesCompact(entries, playlist.hostName, playlist.hostColor, false),
  ];
  return toBase64Url(JSON.stringify(compact));
}

export function decodeCustomPlaylist(token: string): CustomPlaylistChallenge | null {
  try {
    const raw = JSON.parse(fromBase64Url(token.trim())) as unknown;

    // Compact v4 positional array format
    if (Array.isArray(raw) && raw[0] === 4) {
      if (typeof raw[2] !== 'string' || !Array.isArray(raw[3])) return null;
      const games: GameId[] = [];
      for (const item of raw[3]) {
        const g = decodeGameCompact(item);
        if (g && g !== 'party_mix') games.push(g);
        if (games.length >= 10) break;
      }
      if (games.length < 2) return null;

      const title =
        typeof raw[1] === 'string' && raw[1].trim().length > 0
          ? raw[1].trim().slice(0, 48)
          : 'Custom Playlist';
      const region = decodeRegionCompact(raw[4]);
      const flags = typeof raw[5] === 'number' ? raw[5] : 0;
      const hardMode = (flags & 1) !== 0;
      const exactSeed = (flags & 2) !== 0 ? true : undefined;

      const { hostName, hostColor, entries } = decodeEntriesCompact(raw[6], false);
      const top = entries[0];

      return {
        v: 4,
        title,
        seed: raw[2].slice(0, 48),
        games,
        region,
        hardMode,
        exactSeed,
        hostName,
        hostColor,
        hostScore: top?.score,
        hostMaxScore: top?.maxScore,
        hostRoundScores: top?.roundScores,
        entries: entries.length > 0 ? entries : undefined,
      };
    }

    // Legacy v2 object format (100% backwards compatible)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (obj.v !== 2 || typeof obj.s !== 'string' || !Array.isArray(obj.gs)) {
      return null;
    }
    const validIds = new Set(GAMES_CATALOG.map((g) => g.id));
    const games = obj.gs
      .filter((x): x is GameId => typeof x === 'string' && validIds.has(x as GameId))
      .slice(0, 10);
    if (games.length < 2) return null;

    const region = decodeRegionCompact(obj.r);
    const title =
      typeof obj.t === 'string' && obj.t.trim().length > 0
        ? obj.t.trim().slice(0, 48)
        : 'Custom Playlist';
    const hostName =
      typeof obj.h === 'string' && obj.h.trim() ? obj.h.trim().slice(0, 24) : 'Host';
    const hostColor = typeof obj.c === 'string' ? obj.c : '#003082';
    const hostScore = typeof obj.sc === 'number' && Number.isFinite(obj.sc) ? obj.sc : undefined;
    const hostMaxScore = typeof obj.mx === 'number' && Number.isFinite(obj.mx) ? obj.mx : undefined;
    const hostRoundScores = Array.isArray(obj.rs)
      ? obj.rs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
      : undefined;

    return {
      v: 2,
      title,
      seed: obj.s.slice(0, 48),
      games,
      region,
      hardMode: obj.hm === 1 || obj.hm === true,
      exactSeed: obj.es === 1 || obj.es === true ? true : undefined,
      hostName,
      hostColor,
      hostScore,
      hostMaxScore,
      hostRoundScores,
      entries:
        typeof hostScore === 'number'
          ? [
              {
                name: hostName,
                color: hostColor,
                score: hostScore,
                maxScore: hostMaxScore ?? Math.max(1000, hostScore),
                roundScores: hostRoundScores,
              },
            ]
          : undefined,
    };
  } catch {
    return null;
  }
}

export function buildCustomPlaylistRounds(
  playlist: Pick<CustomPlaylistChallenge, 'seed' | 'games' | 'exactSeed'>
): StaticChallengeRoundSpec[] {
  return playlist.games.map((gameId, idx) => ({
    gameId,
    seed: playlist.exactSeed ? playlist.seed : `${playlist.seed}-pl${idx + 1}`,
  }));
}

export function buildCustomPlaylistUrl(
  playlist: CustomPlaylistChallenge,
  origin = 'https://dailyglobe.nl'
): string {
  const token = encodeCustomPlaylist(playlist);
  const base = origin.replace(/\/+$/, '');
  return `${base}/?p=${encodeURIComponent(token)}`;
}

/**
 * Formats a clean bilingual invite message for WhatsApp / chat sharing.
 */
export function buildChallengeInviteMessage(opts: {
  title: string;
  shareUrl: string;
  lang: Lang;
  score?: number;
  maxScore?: number;
  hardMode?: boolean;
  groupCount?: number;
}): string {
  const locale = opts.lang === 'nl' ? 'nl-NL' : 'en-US';
  const hardTag = opts.hardMode
    ? opts.lang === 'nl'
      ? ' (Moeilijke modus)'
      : ' (Hard Mode)'
    : '';

  if (typeof opts.score === 'number' && typeof opts.maxScore === 'number' && opts.maxScore > 0) {
    const scoreStr = `${opts.score.toLocaleString(locale)}/${opts.maxScore.toLocaleString(locale)}`;
    if (opts.groupCount && opts.groupCount >= 2) {
      return opts.lang === 'nl'
        ? `Groepsuitdaging bij ${opts.title}${hardTag} op dailyglobe.nl (${opts.groupCount} spelers) — mijn score: ${scoreStr}. Speel dezelfde puzzels en kom op het podium!\n${opts.shareUrl}`
        : `Group challenge on ${opts.title}${hardTag} at dailyglobe.nl (${opts.groupCount} players) — my score: ${scoreStr}. Play the exact same puzzles and join the leaderboard!\n${opts.shareUrl}`;
    }
    return opts.lang === 'nl'
      ? `Ik scoorde ${scoreStr} bij ${opts.title}${hardTag} op dailyglobe.nl — speel exact dezelfde puzzel en versla mij!\n${opts.shareUrl}`
      : `I scored ${scoreStr} on ${opts.title}${hardTag} at dailyglobe.nl — play the exact same puzzle and beat my score!\n${opts.shareUrl}`;
  }

  return opts.lang === 'nl'
    ? `Speel deze ${opts.title}${hardTag}-uitdaging op dailyglobe.nl — iedereen krijgt exact dezelfde puzzels!\n${opts.shareUrl}`
    : `Play this ${opts.title}${hardTag} challenge on dailyglobe.nl — everyone gets the exact same seeded puzzles!\n${opts.shareUrl}`;
}

export function getChallengeDisplayTitle(
  selection: MatchGameSelection,
  lang: Lang
): string {
  if (selection === 'party_mix') {
    return lang === 'nl'
      ? `Party Mix (alle ${GAMES_CATALOG.length} spellen)`
      : `Party Mix (all ${GAMES_CATALOG.length} games)`;
  }
  const meta = GAMES_CATALOG.find((g) => g.id === selection);
  return meta ? getGameName(meta, lang) : selection;
}
