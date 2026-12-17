import { GameId } from '../data/i18n';

export type TopSection = 'hub' | 'practice' | 'archive' | 'friends';

export const GAME_SLUGS: Record<GameId, string> = {
  spoordle: 'spoor-dle',
  silhouette: 'omtrek',
  heatmap: 'warmtekaart',
  borderroute: 'grensroute',
  flagreveal: 'vlag-onthullen',
  pinpointer: 'kaartprikker',
  geogrid: 'geogrid',
  capitaldeduction: 'hoofdstad-feiten',
  higherlower: 'hoger-lager',
  neighborrush: 'buurlanden',
  distanceduel: 'afstandsduel',
  capitalsprint: 'hoofdsteden-sprint',
  stationpinpointer: 'ns-stations',
  coordduel: 'breedte-lengtegraad',
  climatedetective: 'klimaatdetective',
  physicalatlas: 'fysische-atlas',
  antipode: 'tegenvoeter',
  nlwater: 'nl-wateren',
  nlprovinces: 'nl-provincies',
  landmarks: 'wereldwonderen',
};

const SLUG_TO_GAME: Record<string, GameId> = {
  ...Object.fromEntries(
    (Object.entries(GAME_SLUGS) as Array<[GameId, string]>).flatMap(([id, slug]) => [
      [slug, id],
      [id, id],
    ])
  ),
  vlaggen: 'flagreveal',
  breedtegraad: 'coordduel',
};

export const SECTION_SLUGS: Record<TopSection, string> = {
  hub: '',
  practice: 'oefenen',
  archive: 'archief',
  friends: 'vrienden',
};

const SLUG_TO_SECTION: Record<string, TopSection> = {
  '': 'hub',
  hub: 'hub',
  oefenen: 'practice',
  practice: 'practice',
  archief: 'archive',
  archive: 'archive',
  vrienden: 'friends',
  friends: 'friends',
};

export interface ParsedRoute {
  section: TopSection;
  gameId: GameId | null;
  miniDaily: boolean;
  passport: boolean;
  joinCode: string | null;
  staticChallengeToken: string | null;
  customPlaylistToken: string | null;
  openPlaylistBuilder: boolean;
  typingQuizMode: 'countries' | 'capitals' | 'flags' | null;
  typingChallengeToken: string | null;
  spoordleChallenge: {
    code: string;
    targetScore?: number;
    challengerName?: string;
  } | null;
  langOverride: 'nl' | 'en' | null;
}

export function getTypingQuizPath(mode: 'countries' | 'capitals' | 'flags'): string {
  if (mode === 'countries') return '/landen-quiz';
  if (mode === 'capitals') return '/hoofdsteden-quiz';
  return '/vlaggen-quiz';
}

export function getPassportPath(): string {
  return '/paspoort';
}

export function getGamePath(gameId: GameId): string {
  return `/${GAME_SLUGS[gameId]}`;
}

export function getSectionPath(section: TopSection): string {
  const slug = SECTION_SLUGS[section];
  return slug ? `/${slug}` : '/';
}

export function parseRouteFromLocation(pathname: string, search: string): ParsedRoute {
  const params = new URLSearchParams(search);
  const langParam = params.get('lang');
  const langOverride = langParam === 'nl' || langParam === 'en' ? langParam : null;

  const base: ParsedRoute = {
    section: 'hub',
    gameId: null,
    miniDaily: false,
    passport: false,
    joinCode: null,
    staticChallengeToken: null,
    customPlaylistToken: null,
    openPlaylistBuilder: false,
    typingQuizMode: null,
    typingChallengeToken: null,
    spoordleChallenge: null,
    langOverride,
  };

  // Typing Quiz static challenge link (?quiz=<token>)
  const quizToken = params.get('quiz');
  if (quizToken && quizToken.trim().length > 0) {
    const cleanPath = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    const inferredMode: 'countries' | 'capitals' | 'flags' =
      cleanPath === 'hoofdsteden-quiz' || cleanPath === 'capitals-quiz'
        ? 'capitals'
        : cleanPath === 'vlaggen-quiz' || cleanPath === 'flags-quiz'
          ? 'flags'
          : 'countries';
    return {
      ...base,
      section: 'practice',
      typingQuizMode: inferredMode,
      typingChallengeToken: quizToken.trim(),
    };
  }

  // Custom static playlist link (?p=<token> or legacy ?playlist=<token>)
  const playlistToken = params.get('p') || params.get('playlist');
  if (playlistToken && playlistToken.trim().length > 0) {
    return {
      ...base,
      section: 'friends',
      customPlaylistToken: playlistToken.trim(),
    };
  }

  // Static friend challenge link (?c=<token> or legacy ?challenge=<token>)
  const challengeToken = params.get('c') || params.get('challenge');
  if (challengeToken && challengeToken.trim().length > 0) {
    return {
      ...base,
      section: 'friends',
      staticChallengeToken: challengeToken.trim(),
    };
  }

  const join = params.get('join');
  if (join && join.trim().length === 6) {
    return {
      ...base,
      section: 'friends',
      joinCode: join.toUpperCase().trim(),
    };
  }

  const spoordleChallengeCode = params.get('spoordleChallenge');
  if (spoordleChallengeCode && spoordleChallengeCode.trim().length > 0) {
    const cleanCode = spoordleChallengeCode.trim().toUpperCase().slice(0, 16);
    const targetRaw = params.get('target');
    const parsedTarget = targetRaw ? Number.parseInt(targetRaw, 10) : NaN;
    const byRaw = params.get('by')?.trim().slice(0, 40);
    return {
      ...base,
      gameId: 'spoordle',
      spoordleChallenge: {
        code: cleanCode,
        targetScore: Number.isFinite(parsedTarget) && parsedTarget >= 0 ? parsedTarget : undefined,
        challengerName: byRaw || undefined,
      },
    };
  }

  const modeParam = params.get('mode');
  if (modeParam === 'mini') {
    return { ...base, miniDaily: true };
  }

  const gameParam = params.get('game');
  if (gameParam && SLUG_TO_GAME[gameParam.toLowerCase()]) {
    return { ...base, gameId: SLUG_TO_GAME[gameParam.toLowerCase()] };
  }

  const sectionParam = params.get('section');
  if (sectionParam && SLUG_TO_SECTION[sectionParam.toLowerCase()]) {
    return { ...base, section: SLUG_TO_SECTION[sectionParam.toLowerCase()] };
  }

  // Clean URL pathname routing: /spoor-dle, /nl-provincies, /oefenen, /archief, /vrienden, /paspoort, /kleine-daily, /landen-quiz, /hoofdsteden-quiz, /vlaggen-quiz
  const cleanSeg = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleanSeg === 'paspoort' || cleanSeg === 'passport') {
    return { ...base, passport: true };
  }
  if (cleanSeg === 'landen-quiz' || cleanSeg === 'countries-quiz') {
    return { ...base, section: 'practice', typingQuizMode: 'countries' };
  }
  if (cleanSeg === 'hoofdsteden-quiz' || cleanSeg === 'capitals-quiz') {
    return { ...base, section: 'practice', typingQuizMode: 'capitals' };
  }
  if (cleanSeg === 'vlaggen-quiz' || cleanSeg === 'flags-quiz') {
    return { ...base, section: 'practice', typingQuizMode: 'flags' };
  }
  if (cleanSeg === 'playlist' || cleanSeg === 'afspeellijst') {
    return { ...base, section: 'friends', openPlaylistBuilder: true };
  }
  if (cleanSeg === 'kleine-daily' || cleanSeg === 'mini-daily') {
    return { ...base, miniDaily: true };
  }
  if (cleanSeg && SLUG_TO_GAME[cleanSeg]) {
    return { ...base, gameId: SLUG_TO_GAME[cleanSeg] };
  }
  if (SLUG_TO_SECTION[cleanSeg]) {
    return { ...base, section: SLUG_TO_SECTION[cleanSeg] };
  }

  return base;
}

export function pushRoutePath(path: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname + window.location.search;
  if (current === path) return;
  try {
    if (replace) {
      window.history.replaceState({}, '', path);
    } else {
      window.history.pushState({}, '', path);
    }
  } catch {
    // Ignore history API restrictions in opaque sandbox origins
  }
}
