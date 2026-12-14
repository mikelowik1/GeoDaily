import { GAMES_CATALOG, GameId } from '../data/i18n';
import { createSeededRng, shuffleSeeded } from './geoMath';
import { RegionFilter } from './hubHelpers';

export type MultiplayerMode = 'async' | 'live';

// All 20 games are supported in Friends challenges, Party Mix & Custom Playlists
export type MultiplayerGameId = GameId;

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
// 100% STATIC URL-ENCODED FRIEND CHALLENGES (ALL 18 GAMES + PARTY MIX)
// ---------------------------------------------------------------------------

export interface StaticChallengeRoundSpec {
  gameId: GameId;
  seed: string;
}

export interface StaticFriendChallenge {
  v: 1;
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
}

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

export function encodeStaticChallenge(challenge: StaticFriendChallenge): string {
  const compact = {
    v: 1,
    s: challenge.seed.slice(0, 48),
    g: challenge.gameSelection,
    n: challenge.roundCount,
    r: challenge.region,
    hm: challenge.hardMode ? 1 : undefined,
    es: challenge.exactSeed ? 1 : undefined,
    h: challenge.hostName.slice(0, 24),
    c: challenge.hostColor,
    sc: typeof challenge.hostScore === 'number' ? challenge.hostScore : undefined,
    mx: typeof challenge.hostMaxScore === 'number' ? challenge.hostMaxScore : undefined,
    rs: Array.isArray(challenge.hostRoundScores) ? challenge.hostRoundScores : undefined,
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeStaticChallenge(token: string): StaticFriendChallenge | null {
  try {
    const raw = JSON.parse(fromBase64Url(token.trim())) as Record<string, unknown>;
    if (!raw || raw.v !== 1 || typeof raw.s !== 'string' || typeof raw.g !== 'string') {
      return null;
    }
    const validSelection =
      raw.g === 'party_mix' || GAMES_CATALOG.some((g) => g.id === raw.g);
    if (!validSelection) return null;

    const roundCount = raw.n === 1 || raw.n === 3 || raw.n === 5 ? raw.n : 3;
    const region: RegionFilter =
      raw.r === 'Europe' || raw.r === 'Netherlands' ? raw.r : 'World';

    return {
      v: 1,
      seed: raw.s.slice(0, 48),
      gameSelection: raw.g as MatchGameSelection,
      roundCount,
      region,
      hardMode: raw.hm === 1 || raw.hm === true ? true : undefined,
      exactSeed: raw.es === 1 || raw.es === true ? true : undefined,
      hostName: typeof raw.h === 'string' && raw.h.trim() ? raw.h.trim().slice(0, 24) : 'Vriend',
      hostColor: typeof raw.c === 'string' ? raw.c : '#003082',
      hostScore: typeof raw.sc === 'number' && Number.isFinite(raw.sc) ? raw.sc : undefined,
      hostMaxScore: typeof raw.mx === 'number' && Number.isFinite(raw.mx) ? raw.mx : undefined,
      hostRoundScores: Array.isArray(raw.rs)
        ? raw.rs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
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
  return `${base}/vrienden?challenge=${encodeURIComponent(token)}`;
}

// ---------------------------------------------------------------------------
// 100% STATIC URL-ENCODED CUSTOM MULTI-GAME PLAYLISTS (2..10 GAMES)
// ---------------------------------------------------------------------------

export interface CustomPlaylistChallenge {
  v: 2;
  title: string;
  seed: string;
  games: GameId[];
  region: RegionFilter;
  hardMode: boolean;
  hostName: string;
  hostColor: string;
  hostScore?: number;
  hostMaxScore?: number;
  hostRoundScores?: number[];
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
  const compact = {
    v: 2,
    t: playlist.title.trim().slice(0, 48),
    s: playlist.seed.slice(0, 32),
    gs: validGames,
    r: playlist.region,
    hm: playlist.hardMode ? 1 : 0,
    h: playlist.hostName.slice(0, 24),
    c: playlist.hostColor,
    sc: typeof playlist.hostScore === 'number' ? playlist.hostScore : undefined,
    mx: typeof playlist.hostMaxScore === 'number' ? playlist.hostMaxScore : undefined,
    rs: Array.isArray(playlist.hostRoundScores) ? playlist.hostRoundScores : undefined,
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeCustomPlaylist(token: string): CustomPlaylistChallenge | null {
  try {
    const raw = JSON.parse(fromBase64Url(token.trim())) as Record<string, unknown>;
    if (!raw || raw.v !== 2 || typeof raw.s !== 'string' || !Array.isArray(raw.gs)) {
      return null;
    }
    const validIds = new Set(GAMES_CATALOG.map((g) => g.id));
    const games = raw.gs
      .filter((x): x is GameId => typeof x === 'string' && validIds.has(x as GameId))
      .slice(0, 10);
    if (games.length < 2) return null;

    const region: RegionFilter =
      raw.r === 'Europe' || raw.r === 'Netherlands' ? raw.r : 'World';
    const title =
      typeof raw.t === 'string' && raw.t.trim().length > 0
        ? raw.t.trim().slice(0, 48)
        : 'Custom Playlist';

    return {
      v: 2,
      title,
      seed: raw.s.slice(0, 32),
      games,
      region,
      hardMode: raw.hm === 1 || raw.hm === true,
      hostName:
        typeof raw.h === 'string' && raw.h.trim() ? raw.h.trim().slice(0, 24) : 'Host',
      hostColor: typeof raw.c === 'string' ? raw.c : '#003082',
      hostScore: typeof raw.sc === 'number' && Number.isFinite(raw.sc) ? raw.sc : undefined,
      hostMaxScore: typeof raw.mx === 'number' && Number.isFinite(raw.mx) ? raw.mx : undefined,
      hostRoundScores: Array.isArray(raw.rs)
        ? raw.rs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
        : undefined,
    };
  } catch {
    return null;
  }
}

export function buildCustomPlaylistRounds(
  playlist: Pick<CustomPlaylistChallenge, 'seed' | 'games'>
): StaticChallengeRoundSpec[] {
  return playlist.games.map((gameId, idx) => ({
    gameId,
    seed: `${playlist.seed}-pl${idx + 1}`,
  }));
}

export function buildCustomPlaylistUrl(
  playlist: CustomPlaylistChallenge,
  origin = 'https://dailyglobe.nl'
): string {
  const token = encodeCustomPlaylist(playlist);
  const base = origin.replace(/\/+$/, '');
  return `${base}/vrienden?playlist=${encodeURIComponent(token)}`;
}
