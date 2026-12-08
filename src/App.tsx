import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  Download,
  Flame,
  Shield,
  TrainFront,
  Volume2,
  VolumeX,
  Eye,
  Globe2,
  Compass,
  Map as MapIcon,
  Flag,
  MapPin,
  Grid3X3,
  Landmark,
  ArrowUpDown,
  Network,
  Ruler,
  Zap,
  LocateFixed,
  Navigation,
  CloudSun,
  Mountain,
  Orbit,
  Trophy,
  Waves,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import {
  GAME_CATEGORIES,
  GAMES_CATALOG,
  GameCategoryFilter,
  GameId,
  UI_TEXT,
  getGameName,
} from './data/i18n';
import {
  RegionFilter,
  buildGauntletShareCard,
  generateMiniDailyGames,
  generateSpoordleRounds,
} from './engine/gameLogic';
import { getDayNumber, getRouteComposition } from './engine/spoordleLogic';
import { getTodayDateString } from './engine/geoMath';
import {
  DailyProgressMap,
  PlayerProfile,
  UserPrefs,
  computeStreakInfo,
  getCachedDailyBundle,
  loadDailyProgress,
  loadPrefs,
  loadProfile,
  loadSavedLeagueCodes,
  prefetchNext7DaysOffline,
  saveDailyResult,
  savePrefs,
  saveProfile,
} from './utils/storage';
import type { SpoordleFriendChallenge } from './components/games/SpoordleGame';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useGameHotkeys } from './hooks/useGameHotkeys';
import { applyPageSeoMeta, buildPageSeoMeta } from './utils/seo';
import {
  getGamePath,
  getSectionPath,
  getTypingQuizPath,
  parseRouteFromLocation,
  pushRoutePath,
} from './utils/router';
import { downloadOrShareScoreCardPng } from './utils/scoreCardPng';
import {
  TypingQuizChallenge,
  TypingQuizMode,
  decodeTypingChallenge,
} from './engine/typingQuizLogic';
import type { QuizScope } from './data/worldQuizData';

// Lazy-loaded route & game bundles for fast static initial load
const TypingQuizPractice = lazy(() =>
  import('./components/TypingQuizPractice').then((m) => ({ default: m.TypingQuizPractice }))
);
const RouteMap = lazy(() =>
  import('./components/games/spoordle/RouteMap').then((m) => ({ default: m.RouteMap }))
);
const SpoordleGame = lazy(() =>
  import('./components/games/SpoordleGame').then((m) => ({ default: m.SpoordleGame }))
);
const SilhouetteGame = lazy(() =>
  import('./components/games/SilhouetteGame').then((m) => ({ default: m.SilhouetteGame }))
);
const HeatMapGame = lazy(() =>
  import('./components/games/HeatMapGame').then((m) => ({ default: m.HeatMapGame }))
);
const BorderRouteGame = lazy(() =>
  import('./components/games/BorderRouteGame').then((m) => ({ default: m.BorderRouteGame }))
);
const FlagRevealGame = lazy(() =>
  import('./components/games/FlagRevealGame').then((m) => ({ default: m.FlagRevealGame }))
);
const MapPinpointerGame = lazy(() =>
  import('./components/games/MapPinpointerGame').then((m) => ({ default: m.MapPinpointerGame }))
);
const GeoGridGame = lazy(() =>
  import('./components/games/GeoGridGame').then((m) => ({ default: m.GeoGridGame }))
);
const CapitalDeductionGame = lazy(() =>
  import('./components/games/CapitalDeductionGame').then((m) => ({
    default: m.CapitalDeductionGame,
  }))
);
const HigherLowerGame = lazy(() =>
  import('./components/games/HigherLowerGame').then((m) => ({ default: m.HigherLowerGame }))
);
const NeighborRushGame = lazy(() =>
  import('./components/games/NeighborRushGame').then((m) => ({ default: m.NeighborRushGame }))
);
const DistanceDuelGame = lazy(() =>
  import('./components/games/DistanceDuelGame').then((m) => ({ default: m.DistanceDuelGame }))
);
const CapitalSprintGame = lazy(() =>
  import('./components/games/CapitalSprintGame').then((m) => ({ default: m.CapitalSprintGame }))
);
const StationPinpointerGame = lazy(() =>
  import('./components/games/StationPinpointerGame').then((m) => ({
    default: m.StationPinpointerGame,
  }))
);
const CoordDuelGame = lazy(() =>
  import('./components/games/CoordDuelGame').then((m) => ({ default: m.CoordDuelGame }))
);
const ClimateDetectiveGame = lazy(() =>
  import('./components/games/ClimateDetectiveGame').then((m) => ({
    default: m.ClimateDetectiveGame,
  }))
);
const PhysicalAtlasGame = lazy(() =>
  import('./components/games/PhysicalAtlasGame').then((m) => ({ default: m.PhysicalAtlasGame }))
);
const AntipodeGame = lazy(() =>
  import('./components/games/AntipodeGame').then((m) => ({ default: m.AntipodeGame }))
);
const NlWaterGame = lazy(() =>
  import('./components/games/NlWaterGame').then((m) => ({ default: m.NlWaterGame }))
);
const ArchiveView = lazy(() =>
  import('./components/ArchiveView').then((m) => ({ default: m.ArchiveView }))
);
const PracticeView = lazy(() =>
  import('./components/PracticeView').then((m) => ({ default: m.PracticeView }))
);
const MultiplayerHub = lazy(() =>
  import('./components/MultiplayerHub').then((m) => ({ default: m.MultiplayerHub }))
);
const GlobalStatsModal = lazy(() =>
  import('./components/GlobalStatsModal').then((m) => ({ default: m.GlobalStatsModal }))
);

type TopSection = 'hub' | 'practice' | 'archive' | 'friends';
type GauntletMode = 'mini' | 'full';

interface ActiveGameSession {
  gameId: GameId;
  mode: 'daily' | 'archive' | 'practice' | 'gauntlet';
  seed: string;
  dateKey?: string;
  region: RegionFilter;
  modeLabel: string;
  spoordleChallenge?: SpoordleFriendChallenge | null;
}

const GAME_ICONS: Record<GameId, React.ComponentType<{ className?: string }>> = {
  spoordle: TrainFront,
  silhouette: Compass,
  heatmap: Globe2,
  borderroute: MapIcon,
  flagreveal: Flag,
  pinpointer: MapPin,
  geogrid: Grid3X3,
  capitaldeduction: Landmark,
  higherlower: ArrowUpDown,
  neighborrush: Network,
  distanceduel: Ruler,
  capitalsprint: Zap,
  stationpinpointer: LocateFixed,
  coordduel: Navigation,
  climatedetective: CloudSun,
  physicalatlas: Mountain,
  antipode: Orbit,
  nlwater: Waves,
};

const REGION_NL_LABELS: Record<RegionFilter, string> = {
  World: 'Wereld',
  Europe: 'Europa',
  Netherlands: 'Nederland',
};

function isDutchGame(gameId: GameId): boolean {
  return gameId === 'spoordle' || gameId === 'stationpinpointer' || gameId === 'nlwater';
}

function getTimeToMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function resolveBootFromLocation(
  today: string,
  pathname: string,
  search: string
): {
  section: TopSection;
  activeSession: ActiveGameSession | null;
  gauntletQueue: GameId[] | null;
  gauntletMode: GauntletMode;
  initialJoinCode: string | null;
  initialStaticChallenge: string | null;
  activeTypingQuiz: {
    mode: TypingQuizMode;
    scope: QuizScope;
    challenge: TypingQuizChallenge | null;
  } | null;
  langOverride: 'nl' | 'en' | null;
} {
  const parsed = parseRouteFromLocation(pathname, search);
  let activeTypingQuiz: {
    mode: TypingQuizMode;
    scope: QuizScope;
    challenge: TypingQuizChallenge | null;
  } | null = null;
  if (parsed.typingChallengeToken) {
    const decoded = decodeTypingChallenge(parsed.typingChallengeToken);
    if (decoded) {
      activeTypingQuiz = {
        mode: decoded.mode,
        scope: decoded.scope,
        challenge: decoded,
      };
    } else if (parsed.typingQuizMode) {
      activeTypingQuiz = {
        mode: parsed.typingQuizMode,
        scope: 'World',
        challenge: null,
      };
    }
  } else if (parsed.typingQuizMode) {
    activeTypingQuiz = {
      mode: parsed.typingQuizMode,
      scope: 'World',
      challenge: null,
    };
  }

  const base = {
    section: parsed.section as TopSection,
    activeSession: null as ActiveGameSession | null,
    gauntletQueue: null as GameId[] | null,
    gauntletMode: 'full' as GauntletMode,
    initialJoinCode: parsed.joinCode,
    initialStaticChallenge: parsed.staticChallengeToken,
    activeTypingQuiz,
    langOverride: parsed.langOverride,
  };

  if (parsed.spoordleChallenge) {
    const ch = parsed.spoordleChallenge;
    return {
      ...base,
      activeSession: {
        gameId: 'spoordle',
        mode: 'practice',
        seed: `challenge:${ch.code}`,
        region: 'Netherlands',
        modeLabel: `Vriendenuitdaging · ${ch.code}`,
        spoordleChallenge: ch,
      },
    };
  }

  if (parsed.gameId) {
    return {
      ...base,
      activeSession: {
        gameId: parsed.gameId,
        mode: 'daily',
        seed: today,
        dateKey: today,
        region: isDutchGame(parsed.gameId) ? 'Netherlands' : 'World',
        modeLabel: `Daily · ${today}`,
      },
    };
  }

  if (parsed.miniDaily) {
    const ids = generateMiniDailyGames(today);
    const first = ids[0];
    if (first) {
      return {
        ...base,
        gauntletMode: 'mini',
        gauntletQueue: ids,
        activeSession: {
          gameId: first,
          mode: 'gauntlet',
          seed: today,
          dateKey: today,
          region: isDutchGame(first) ? 'Netherlands' : 'World',
          modeLabel: `Mini Daily 5 · ${today}`,
        },
      };
    }
  }

  return base;
}

function getInitialUrlBoot(today: string) {
  if (typeof window === 'undefined') {
    return resolveBootFromLocation(today, '/', '');
  }
  return resolveBootFromLocation(today, window.location.pathname, window.location.search);
}

export default function App() {
  const today = getTodayDateString();
  const initialBoot = useMemo(() => getInitialUrlBoot(today), [today]);

  const [section, setSection] = useState<TopSection>(initialBoot.section);
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    const loaded = loadPrefs();
    if (initialBoot.langOverride && loaded.lang !== initialBoot.langOverride) {
      const updated: UserPrefs = { ...loaded, lang: initialBoot.langOverride };
      savePrefs(updated);
      return updated;
    }
    return loaded;
  });
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [dailyProgress, setDailyProgress] = useState<DailyProgressMap>(() => loadDailyProgress());
  const [activeSession, setActiveSession] = useState<ActiveGameSession | null>(
    initialBoot.activeSession
  );
  const [gauntletQueue, setGauntletQueue] = useState<GameId[] | null>(initialBoot.gauntletQueue);
  const [gauntletMode, setGauntletMode] = useState<GauntletMode>(initialBoot.gauntletMode);
  const [gauntletDate, setGauntletDate] = useState<string>(today);
  const [gauntletIndex, setGauntletIndex] = useState(0);
  const [summaryModalMode, setSummaryModalMode] = useState<GauntletMode | null>(null);
  const [copiedGauntlet, setCopiedGauntlet] = useState(false);
  const [countdown, setCountdown] = useState(() => getTimeToMidnight());
  const [cachedDaysCount, setCachedDaysCount] = useState(8);
  const [initialJoinCode, setInitialJoinCode] = useState<string | null>(initialBoot.initialJoinCode);
  const [initialStaticChallenge, setInitialStaticChallenge] = useState<string | null>(
    initialBoot.initialStaticChallenge
  );
  const [activeTypingQuiz, setActiveTypingQuiz] = useState<{
    mode: TypingQuizMode;
    scope: QuizScope;
    challenge: TypingQuizChallenge | null;
  } | null>(initialBoot.activeTypingQuiz);
  const [hubCategory, setHubCategory] = useState<GameCategoryFilter>('all');
  const [showGlobalStats, setShowGlobalStats] = useState(false);
  const hasMountedRouteRef = useRef(false);
  const skipNextPushRef = useRef(false);

  const t = UI_TEXT[prefs.lang];
  const isDark = prefs.theme === 'dark';

  // Sync light/dark theme onto <html> and mobile browser theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B1220' : '#003082');
    }
  }, [isDark]);

  // Close summary modal on Escape
  useGameHotkeys({
    enabled: Boolean(summaryModalMode),
    onEscape: () => setSummaryModalMode(null),
  });

  // Sync browser URL via history.pushState so Back/Forward and clean share links work naturally
  useEffect(() => {
    if (!hasMountedRouteRef.current) {
      hasMountedRouteRef.current = true;
      // Preserve incoming challenge/join query params on first paint; otherwise normalize clean path
      if (
        !initialBoot.initialJoinCode &&
        !initialBoot.initialStaticChallenge &&
        !initialBoot.activeSession?.spoordleChallenge &&
        !initialBoot.activeTypingQuiz?.challenge
      ) {
        const target = activeSession
          ? getGamePath(activeSession.gameId)
          : activeTypingQuiz
            ? getTypingQuizPath(activeTypingQuiz.mode)
            : getSectionPath(section);
        pushRoutePath(target, true);
      }
      return;
    }
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const nextPath = activeSession
      ? getGamePath(activeSession.gameId)
      : activeTypingQuiz
        ? getTypingQuizPath(activeTypingQuiz.mode)
        : getSectionPath(section);
    pushRoutePath(nextPath, false);
  }, [section, activeSession?.gameId, activeTypingQuiz?.mode]);

  // Listen to browser/phone Back & Forward (popstate)
  useEffect(() => {
    const onPopState = () => {
      skipNextPushRef.current = true;
      const boot = resolveBootFromLocation(today, window.location.pathname, window.location.search);
      setSection(boot.section);
      setActiveSession(boot.activeSession);
      setActiveTypingQuiz(boot.activeTypingQuiz);
      setGauntletQueue(boot.gauntletQueue);
      setGauntletMode(boot.gauntletMode);
      setInitialJoinCode(boot.initialJoinCode);
      setInitialStaticChallenge(boot.initialStaticChallenge);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [today]);

  // Sync dynamic SEO title, description, OpenGraph, Twitter & canonical URL on route/language changes
  useEffect(() => {
    if (activeTypingQuiz) {
      const isCountries = activeTypingQuiz.mode === 'countries';
      document.title =
        prefs.lang === 'nl'
          ? isCountries
            ? 'Alle 197 Landen Typen — Oefenmodus met Timer | dailyglobe.nl'
            : 'Alle 197 Hoofdsteden Typen — Oefenmodus met Timer | dailyglobe.nl'
          : isCountries
            ? 'Type All 197 World Countries — Timed Practice | dailyglobe.nl'
            : 'Type All 197 World Capitals — Timed Practice | dailyglobe.nl';
      return;
    }
    applyPageSeoMeta(
      buildPageSeoMeta({
        section,
        gameId: activeSession?.gameId ?? null,
        lang: prefs.lang,
        origin: 'https://dailyglobe.nl',
      })
    );
  }, [section, activeSession?.gameId, activeTypingQuiz?.mode, prefs.lang]);

  // Prefetch today + next 7 days into offline localStorage cache (100% static client-side)
  useEffect(() => {
    getCachedDailyBundle(today);
    prefetchNext7DaysOffline(today).then((n) => setCachedDaysCount(n));
  }, [today]);

  // Live countdown to local midnight
  useEffect(() => {
    const id = setInterval(() => setCountdown(getTimeToMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  const updatePrefs = (patch: Partial<UserPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
  };

  const handleUpdateProfile = (next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const todayMap = dailyProgress[today] ?? {};
  const completedTodayCount = GAMES_CATALOG.filter(
    (g) => todayMap[g.id]?.status === 'completed'
  ).length;
  const streakInfo = useMemo(
    () => computeStreakInfo(dailyProgress, today),
    [dailyProgress, today]
  );
  const streak = streakInfo.current;

  // Today's exact spoordle.nl routes, day number, composition & rotating Mini Daily 5 selection
  const todaySpoordleRoutes = useMemo(() => generateSpoordleRounds(today, 5), [today]);
  const todaySpoordlePreview = todaySpoordleRoutes[0];
  const todaySpoordleDayNum = useMemo(() => getDayNumber(today), [today]);
  const todaySpoordleComp = useMemo(
    () => getRouteComposition(todaySpoordleRoutes),
    [todaySpoordleRoutes]
  );
  const todayMiniDailyIds = useMemo(() => generateMiniDailyGames(today), [today]);
  const todayMiniDailyGames = useMemo(
    () =>
      todayMiniDailyIds
        .map((id) => GAMES_CATALOG.find((g) => g.id === id)!)
        .filter(Boolean),
    [todayMiniDailyIds]
  );
  const miniCompletedCount = todayMiniDailyGames.filter(
    (g) => todayMap[g.id]?.status === 'completed'
  ).length;
  const miniDone = miniCompletedCount === todayMiniDailyGames.length;
  const miniCompletionPct = Math.round(
    (miniCompletedCount / Math.max(1, todayMiniDailyGames.length)) * 100
  );
  const miniEarnedScore = todayMiniDailyGames.reduce(
    (sum, g) => sum + (todayMap[g.id]?.status === 'completed' ? todayMap[g.id]!.score : 0),
    0
  );
  const miniTotalMaxScore = todayMiniDailyGames.reduce(
    (sum, g) => sum + (todayMap[g.id]?.maxScore ?? g.maxScore),
    0
  );
  const fullEarnedScore = GAMES_CATALOG.reduce(
    (sum, g) => sum + (todayMap[g.id]?.status === 'completed' ? todayMap[g.id]!.score : 0),
    0
  );
  const fullTotalMaxScore = GAMES_CATALOG.reduce(
    (sum, g) => sum + (todayMap[g.id]?.maxScore ?? g.maxScore),
    0
  );

  const launchDailyGame = (gameId: GameId) => {
    setGauntletQueue(null);
    setActiveSession({
      gameId,
      mode: 'daily',
      seed: today,
      dateKey: today,
      region: isDutchGame(gameId) ? 'Netherlands' : 'World',
      modeLabel: `${prefs.lang === 'nl' ? 'Dagelijks' : 'Daily'} · ${today}`,
    });
  };

  const launchArchiveGame = (gameId: GameId, dateStr: string) => {
    setGauntletQueue(null);
    setActiveSession({
      gameId,
      mode: 'archive',
      seed: dateStr,
      dateKey: dateStr,
      region: isDutchGame(gameId) ? 'Netherlands' : 'World',
      modeLabel: `${prefs.lang === 'nl' ? 'Archief' : 'Archive'} · ${dateStr}`,
    });
  };

  const launchArchiveMiniDaily = (dateStr: string) => {
    const dateIds = generateMiniDailyGames(dateStr);
    const dayMap = dailyProgress[dateStr] ?? {};
    const unplayed = dateIds.filter((id) => dayMap[id]?.status !== 'completed');
    const queue = unplayed.length > 0 ? unplayed : dateIds;
    setGauntletMode('mini');
    setGauntletDate(dateStr);
    setGauntletQueue(queue);
    setGauntletIndex(0);
    setSummaryModalMode(null);
    const first = queue[0];
    setActiveSession({
      gameId: first,
      mode: 'gauntlet',
      seed: dateStr,
      dateKey: dateStr,
      region: isDutchGame(first) ? 'Netherlands' : 'World',
      modeLabel: `${t.miniDaily} · ${dateStr}`,
    });
  };

  const launchPracticeGame = (gameId: GameId, region: RegionFilter) => {
    setGauntletQueue(null);
    const randomSeed = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const regionLabel = prefs.lang === 'nl' ? REGION_NL_LABELS[region] : region;
    setActiveSession({
      gameId,
      mode: 'practice',
      seed: randomSeed,
      region,
      modeLabel: `${prefs.lang === 'nl' ? 'Oefenen' : 'Practice'} · ${regionLabel}`,
    });
  };

  const startMiniDaily = () => {
    setGauntletDate(today);
    const unplayed = todayMiniDailyIds.filter((id) => todayMap[id]?.status !== 'completed');
    if (unplayed.length === 0) {
      setSummaryModalMode('mini');
      return;
    }
    setGauntletMode('mini');
    setGauntletQueue(unplayed);
    setGauntletIndex(0);
    setSummaryModalMode(null);
    const first = unplayed[0];
    setActiveSession({
      gameId: first,
      mode: 'gauntlet',
      seed: today,
      dateKey: today,
      region: isDutchGame(first) ? 'Netherlands' : 'World',
      modeLabel: `${t.miniDaily} · ${today}`,
    });
  };

  const startDailyGauntlet = () => {
    setActiveTypingQuiz(null);
    setGauntletDate(today);
    const unplayed = GAMES_CATALOG.filter((g) => todayMap[g.id]?.status !== 'completed').map(
      (g) => g.id
    );
    const queue = unplayed.length > 0 ? unplayed : GAMES_CATALOG.map((g) => g.id);
    setGauntletMode('full');
    setGauntletQueue(queue);
    setGauntletIndex(0);
    setSummaryModalMode(null);
    const first = queue[0];
    setActiveSession({
      gameId: first,
      mode: 'gauntlet',
      seed: today,
      dateKey: today,
      region: isDutchGame(first) ? 'Netherlands' : 'World',
      modeLabel: `${t.dailyGauntlet} · ${today}`,
    });
  };

  const advanceGauntlet = () => {
    if (!gauntletQueue) return;
    const nextIdx = gauntletIndex + 1;
    if (nextIdx >= gauntletQueue.length) {
      setActiveSession(null);
      setGauntletQueue(null);
      setSummaryModalMode(gauntletMode);
      setSection(gauntletDate === today ? 'hub' : 'archive');
      return;
    }
    setGauntletIndex(nextIdx);
    const nextGame = gauntletQueue[nextIdx];
    const modeTitle = gauntletMode === 'mini' ? t.miniDaily : t.dailyGauntlet;
    setActiveSession({
      gameId: nextGame,
      mode: 'gauntlet',
      seed: gauntletDate,
      dateKey: gauntletDate,
      region: isDutchGame(nextGame) ? 'Netherlands' : 'World',
      modeLabel: `${modeTitle} · ${gauntletDate}`,
    });
  };

  const syncGameResultForDate = (
    gameId: GameId,
    dateKey: string,
    score: number,
    maxScore: number,
    emojiRows: string[]
  ) => {
    const updated = saveDailyResult({
      gameId,
      date: dateKey,
      status: 'completed',
      score,
      maxScore,
      emojiRows,
      completedAt: Date.now(),
    });
    setDailyProgress(updated);

    // Automatically sync completed today scores to any saved private daily leagues
    if (dateKey === today) {
      const leagueCodes = loadSavedLeagueCodes();
      leagueCodes.forEach((code) => {
        fetch(`/api/v1/leagues/${code}/sync-score`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: profile.userId,
            displayName: profile.displayName,
            avatarColor: profile.avatarColor,
            date: today,
            scores: { [gameId]: score },
          }),
        }).catch(() => {});
      });
    }
  };

  const handleGameComplete = (score: number, maxScore: number, emojiRows: string[]) => {
    if (!activeSession) return;
    if (activeSession.dateKey) {
      syncGameResultForDate(activeSession.gameId, activeSession.dateKey, score, maxScore, emojiRows);
    }
  };

  const handleSpoordleCompleteDate = (
    dateKey: string,
    score: number,
    maxScore: number,
    emojiRows: string[]
  ) => {
    syncGameResultForDate('spoordle', dateKey, score, maxScore, emojiRows);
  };

  const getStatsForGame = (gameId: GameId) => {
    const scores: number[] = [];
    Object.values(dailyProgress).forEach((day) => {
      const entry = day[gameId];
      if (entry && entry.status === 'completed') scores.push(entry.score);
    });
    if (scores.length === 0) return { played: 0, avgScore: 0, bestScore: 0 };
    return {
      played: scores.length,
      avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      bestScore: Math.max(...scores),
    };
  };

  const summaryDate = gauntletDate || today;
  const summaryDayMap = dailyProgress[summaryDate] ?? {};

  const miniShareText = useMemo(() => {
    const ids = generateMiniDailyGames(summaryDate);
    const items = ids
      .map((id) => GAMES_CATALOG.find((g) => g.id === id)!)
      .filter(Boolean)
      .map((g) => ({
        gameId: g.id,
        name: getGameName(g, prefs.lang),
        score: summaryDayMap[g.id]?.score ?? 0,
        maxScore: summaryDayMap[g.id]?.maxScore ?? g.maxScore,
      }));
    return buildGauntletShareCard(summaryDate, items, t.miniDaily);
  }, [summaryDate, summaryDayMap, prefs.lang, t.miniDaily]);

  const gauntletShareText = useMemo(() => {
    const items = GAMES_CATALOG.map((g) => ({
      gameId: g.id,
      name: getGameName(g, prefs.lang),
      score: summaryDayMap[g.id]?.score ?? 0,
      maxScore: summaryDayMap[g.id]?.maxScore ?? g.maxScore,
    }));
    return buildGauntletShareCard(summaryDate, items, t.dailyGauntlet);
  }, [summaryDayMap, summaryDate, prefs.lang, t.dailyGauntlet]);

  // -------------------------------------------------------------------------
  // RENDER ACTIVE GAME VIEW
  // -------------------------------------------------------------------------
  const renderActiveGame = () => {
    if (!activeSession) return null;
    const sessionKey = `${activeSession.gameId}-${activeSession.seed}`;
    const commonProps = {
      seed: activeSession.seed,
      modeLabel: activeSession.modeLabel,
      region: activeSession.region,
      lang: prefs.lang,
      colorblind: prefs.colorblind,
      soundEnabled: prefs.soundEnabled,
      onBack: () => {
        setActiveSession(null);
        setGauntletQueue(null);
      },
      onComplete: handleGameComplete,
      onPlayNewSeed:
        activeSession.mode === 'practice'
          ? () => launchPracticeGame(activeSession.gameId, activeSession.region)
          : undefined,
      onNextGauntlet: gauntletQueue ? advanceGauntlet : undefined,
      gauntletProgress: gauntletQueue
        ? {
            current: gauntletIndex + 1,
            total: gauntletQueue.length,
            label: gauntletMode === 'mini' ? t.miniDaily : t.dailyGauntlet,
            nextLabel:
              gauntletIndex + 1 >= gauntletQueue.length
                ? t.finishGame
                : gauntletMode === 'mini'
                  ? t.nextMiniDaily
                  : t.nextGauntlet,
          }
        : null,
      statsSummary: getStatsForGame(activeSession.gameId),
    };

    switch (activeSession.gameId) {
      case 'spoordle':
        return (
          <SpoordleGame
            key={sessionKey}
            {...commonProps}
            playerName={profile.displayName}
            isPracticeMode={activeSession.mode === 'practice' && !activeSession.spoordleChallenge}
            autoStartPlay={
              activeSession.mode !== 'daily' || Boolean(activeSession.spoordleChallenge)
            }
            initialChallenge={activeSession.spoordleChallenge ?? null}
            onCompleteDate={handleSpoordleCompleteDate}
          />
        );
      case 'silhouette':
        return <SilhouetteGame key={sessionKey} {...commonProps} />;
      case 'heatmap':
        return <HeatMapGame key={sessionKey} {...commonProps} />;
      case 'borderroute':
        return <BorderRouteGame key={sessionKey} {...commonProps} />;
      case 'flagreveal':
        return <FlagRevealGame key={sessionKey} {...commonProps} />;
      case 'pinpointer':
        return <MapPinpointerGame key={sessionKey} {...commonProps} />;
      case 'geogrid':
        return <GeoGridGame key={sessionKey} {...commonProps} />;
      case 'capitaldeduction':
        return <CapitalDeductionGame key={sessionKey} {...commonProps} />;
      case 'higherlower':
        return <HigherLowerGame key={sessionKey} {...commonProps} />;
      case 'neighborrush':
        return <NeighborRushGame key={sessionKey} {...commonProps} />;
      case 'distanceduel':
        return <DistanceDuelGame key={sessionKey} {...commonProps} />;
      case 'capitalsprint':
        return <CapitalSprintGame key={sessionKey} {...commonProps} />;
      case 'stationpinpointer':
        return <StationPinpointerGame key={sessionKey} {...commonProps} />;
      case 'coordduel':
        return <CoordDuelGame key={sessionKey} {...commonProps} />;
      case 'climatedetective':
        return <ClimateDetectiveGame key={sessionKey} {...commonProps} />;
      case 'physicalatlas':
        return <PhysicalAtlasGame key={sessionKey} {...commonProps} />;
      case 'antipode':
        return <AntipodeGame key={sessionKey} {...commonProps} />;
      case 'nlwater':
        return <NlWaterGame key={sessionKey} {...commonProps} />;
    }
  };

  const featuredMeta = GAMES_CATALOG[0];
  // When filtering specifically by 'rail', include Spoor-dle alongside NS Station Pinpointer
  const filteredSuitePool =
    hubCategory === 'all'
      ? GAMES_CATALOG.slice(1)
      : GAMES_CATALOG.filter((g) => g.category === hubCategory);
  const unplayedGlobalGames = filteredSuitePool.filter((g) => todayMap[g.id]?.status !== 'completed');
  const completedGlobalGames = filteredSuitePool.filter((g) => todayMap[g.id]?.status === 'completed');

  const spoordleToday = todayMap['spoordle'];
  const spoordleDone = spoordleToday?.status === 'completed';
  const spoordlePct =
    spoordleDone && spoordleToday.maxScore > 0
      ? Math.min(100, Math.round((spoordleToday.score / spoordleToday.maxScore) * 100))
      : 0;
  const dailyCompletionPct = Math.round((completedTodayCount / GAMES_CATALOG.length) * 100);

  const doneSurfaceClass = prefs.colorblind
    ? 'border-[#0072B2]/45 bg-[#EFF6FF] hover:border-[#0072B2] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70 dark:hover:border-[#38BDF8]'
    : 'border-[#0D9488]/45 bg-[#F2FBF7] hover:border-[#0D9488] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70 dark:hover:border-[#2DD4BF]';
  const doneBadgeClass = prefs.colorblind
    ? 'bg-[#0072B2] text-white'
    : 'bg-[#0D9488] text-white';
  const doneIconClass = prefs.colorblind
    ? 'bg-[#DBEAFE] text-[#0072B2] group-hover:bg-[#0072B2] group-hover:text-white dark:bg-[#0072B2]/25 dark:text-[#7DD3FC]'
    : 'bg-[#D1FAE5] text-[#047857] group-hover:bg-[#0D9488] group-hover:text-white dark:bg-[#0D9488]/25 dark:text-[#5EEAD4]';
  const doneBarTrackClass = prefs.colorblind
    ? 'bg-[#BFDBFE] dark:bg-[#1E3A5F]'
    : 'bg-[#D1FAE5] dark:bg-[#134E4A]';
  const doneBarFillClass = prefs.colorblind
    ? 'bg-[#0072B2] dark:bg-[#38BDF8]'
    : 'bg-[#0D9488] dark:bg-[#14B8A6]';
  const doneTextClass = prefs.colorblind
    ? 'text-[#0072B2] dark:text-[#7DD3FC]'
    : 'text-[#047857] dark:text-[#5EEAD4]';

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F1B2D] transition-colors dark:bg-[#0B1220] dark:text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#DCE3EC] bg-white/95 backdrop-blur-xs dark:border-[#1E293B] dark:bg-[#0F172A]/95">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveSession(null);
              setActiveTypingQuiz(null);
              setGauntletQueue(null);
              setSection('hub');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#003082] whitespace-nowrap shrink-0 dark:text-[#93C5FD]"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {(
              [
                { id: 'hub', label: t.navHub },
                { id: 'practice', label: t.navPractice },
                { id: 'archive', label: t.navArchive },
                { id: 'friends', label: t.navFriends },
              ] as const
            ).map((item) => {
              const active = !activeSession && !activeTypingQuiz && section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSession(null);
                    setActiveTypingQuiz(null);
                    setGauntletQueue(null);
                    setSection(item.id);
                  }}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#003082] underline decoration-[#F5B700] decoration-2 underline-offset-8 dark:text-white'
                      : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Primary CTA Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="header-theme-toggle"
              aria-pressed={isDark}
              aria-label={isDark ? t.lightMode : t.darkMode}
              title={isDark ? t.lightMode : t.darkMode}
              onClick={() => updatePrefs({ theme: isDark ? 'light' : 'dark' })}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white text-[#334155] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#FBBF24] dark:hover:bg-[#1E293B]"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#003082]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={startDailyGauntlet}
              className="h-10 rounded-lg bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap shrink-0 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              {t.dailyGauntlet}
            </button>
          </div>
        </div>

        {/* Mobile Bottom-of-Header Compact Nav Row */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center justify-around border-t border-[#EDF1F6] bg-white px-2 py-2 md:hidden dark:border-[#1E293B] dark:bg-[#0F172A]"
        >
          {(
            [
              { id: 'hub', label: t.navHub },
              { id: 'practice', label: t.navPractice },
              { id: 'archive', label: t.navArchive },
              { id: 'friends', label: t.navFriends },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSession(null);
                setActiveTypingQuiz(null);
                setGauntletQueue(null);
                setSection(item.id);
              }}
              className={`px-2 py-1 text-xs font-semibold whitespace-nowrap ${
                !activeSession && !activeTypingQuiz && section === item.id
                  ? 'text-[#003082] dark:text-[#93C5FD]'
                  : 'text-[#526075] dark:text-[#94A3B8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main View Switcher (Lazy-Loaded with Clean Fallback) */}
      <main>
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[55vh] max-w-[1140px] flex-col items-center justify-center gap-3 px-4 py-16 text-center">
              <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#DCE3EC] border-t-[#003082] dark:border-[#1E293B] dark:border-t-[#FFC917]" />
              <p className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                {prefs.lang === 'nl' ? 'Spel laden…' : 'Loading game…'}
              </p>
            </div>
          }
        >
        {activeSession ? (
          renderActiveGame()
        ) : activeTypingQuiz ? (
          <TypingQuizPractice
            lang={prefs.lang}
            colorblind={prefs.colorblind}
            soundEnabled={prefs.soundEnabled}
            playerName={profile.displayName}
            initialMode={activeTypingQuiz.mode}
            initialScope={activeTypingQuiz.scope}
            incomingChallenge={activeTypingQuiz.challenge}
            onModeChange={(nextMode) =>
              setActiveTypingQuiz((prev) =>
                prev ? { ...prev, mode: nextMode, challenge: null } : null
              )
            }
            onBack={() => {
              setActiveTypingQuiz(null);
              setSection('practice');
            }}
          />
        ) : section === 'practice' ? (
          <PracticeView
            lang={prefs.lang}
            onLaunchPractice={launchPracticeGame}
            onLaunchTypingQuiz={(mode, scope) => {
              setActiveSession(null);
              setActiveTypingQuiz({ mode, scope, challenge: null });
            }}
          />
        ) : section === 'archive' ? (
          <ArchiveView
            lang={prefs.lang}
            dailyProgress={dailyProgress}
            onPlayArchive={launchArchiveGame}
            onPlayArchiveMiniDaily={launchArchiveMiniDaily}
          />
        ) : section === 'friends' ? (
          <MultiplayerHub
            lang={prefs.lang}
            colorblind={prefs.colorblind}
            soundEnabled={prefs.soundEnabled}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            dailyProgress={dailyProgress}
            initialJoinCode={initialJoinCode}
            onClearInitialJoinCode={() => setInitialJoinCode(null)}
            initialStaticChallengeToken={initialStaticChallenge}
            onClearInitialStaticChallenge={() => setInitialStaticChallenge(null)}
          />
        ) : (
          /* DAILY HUB DASHBOARD */
          <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
            {/* Workspace Utility Toolbar (Stats, EN/NL, Theme, Colorblind, Sound, PWA Install) */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7EE] pb-4 text-xs text-[#526075] dark:border-[#1E293B] dark:text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {t.nextResetIn}{' '}
                  <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-[#F8FAFC]">
                    {countdown}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowGlobalStats(true)}
                  title={
                    prefs.lang === 'nl'
                      ? 'Bekijk reeks, Streak Freeze en statistieken'
                      : 'View streak, Streak Freeze & global statistics'
                  }
                  className="inline-flex items-center gap-1 font-medium text-[#0F1B2D] hover:text-[#003082] dark:text-[#F8FAFC] dark:hover:text-[#93C5FD]"
                >
                  <Flame className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{streak}</span> {t.streakDays}
                  {(streakInfo.freezeAvailable || streakInfo.freezeUsedRecently) && (
                    <Shield
                      className="ml-0.5 h-3.5 w-3.5 text-[#0D9488] dark:text-[#5EEAD4]"
                      aria-label={
                        prefs.lang === 'nl' ? 'Streak Freeze actief' : 'Streak Freeze active'
                      }
                    />
                  )}
                </button>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">
                    {completedTodayCount}/{GAMES_CATALOG.length}
                  </strong>{' '}
                  {t.completedToday}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline">
                  {prefs.lang === 'nl'
                    ? `Offline cache: ${cachedDaysCount} dagen gereed`
                    : `Offline cache: ${cachedDaysCount} days prefetched`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Compact Global Statistics & Recovery Code Button */}
                <button
                  type="button"
                  data-testid="global-stats-btn"
                  onClick={() => setShowGlobalStats(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-2.5 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                >
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.stats}</span>
                </button>

                {/* EN / NL Language Segmented Switch */}
                <div className="inline-flex rounded-lg bg-[#E8EEF5] p-0.5 dark:bg-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => updatePrefs({ lang: 'en' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      prefs.lang === 'en'
                        ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                        : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePrefs({ lang: 'nl' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      prefs.lang === 'nl'
                        ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                        : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    NL
                  </button>
                </div>

                {/* Compact Dark / Light Mode Toggle */}
                <button
                  type="button"
                  data-testid="theme-toggle-btn"
                  aria-pressed={isDark}
                  aria-label={isDark ? t.lightMode : t.darkMode}
                  title={isDark ? t.lightMode : t.darkMode}
                  onClick={() => updatePrefs({ theme: isDark ? 'light' : 'dark' })}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                >
                  {isDark ? (
                    <Sun className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[#003082]" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{isDark ? t.lightMode : t.darkMode}</span>
                </button>

                {/* Colorblind-Safe Palette Toggle */}
                <button
                  type="button"
                  aria-pressed={prefs.colorblind}
                  onClick={() => updatePrefs({ colorblind: !prefs.colorblind })}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    prefs.colorblind
                      ? 'border-[#0072B2] bg-[#EBF5FB] text-[#0072B2] dark:border-[#38BDF8] dark:bg-[#0C2540] dark:text-[#7DD3FC]'
                      : 'border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.colorblind}</span>
                </button>

                {/* Sound Toggle */}
                <button
                  type="button"
                  aria-pressed={prefs.soundEnabled}
                  aria-label={t.soundFx}
                  onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                >
                  {prefs.soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#94A3B8]" />
                  )}
                </button>

                {/* Compact PWA Install Button (only visible when installable) */}
                <PWAInstallButton lang={prefs.lang} />
              </div>
            </div>

            {/* Featured Flagship Spotlight: SPOOR-DLE */}
            <section
              className={`mb-10 grid grid-cols-1 items-stretch gap-6 rounded-2xl border p-6 shadow-xs transition-colors lg:grid-cols-12 lg:p-8 ${
                spoordleDone
                  ? prefs.colorblind
                    ? 'border-[#0072B2]/45 bg-[#EFF6FF] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70'
                    : 'border-[#0D9488]/45 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70'
                  : 'border-[#D4DCE6] bg-white dark:border-[#243247] dark:bg-[#111B2E]'
              }`}
            >
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-xs font-semibold text-[#003082] dark:text-[#93C5FD]">
                      {t.featuredDaily} · {prefs.lang === 'nl' ? 'Dag' : 'Day'} #{todaySpoordleDayNum} · {today}
                    </p>
                    {spoordleDone && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${doneBadgeClass}`}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {t.completed}
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F1B2D] sm:text-4xl dark:text-white">
                    {getGameName(featuredMeta, prefs.lang)}
                  </h1>
                  <p className="mt-3 max-w-xl text-base leading-relaxed text-[#526075] dark:text-[#CBD5E1]">
                    {prefs.lang === 'nl' ? featuredMeta.subtitleNl : featuredMeta.subtitleEn}.{' '}
                    {prefs.lang === 'nl'
                      ? 'Schat de NS-reistijd tussen vijf Nederlandse stations uit 2.500 echte trajecten, verdien tot 1.000 punten per rit en pak +250 bonuspunten met het juiste overstapstation.'
                      : 'Estimate NS train travel times across 5 daily routes from 2,500 real Dutch journeys, earn up to 1,000 points per route, and score +250 bonus points for the transfer station.'}
                  </p>

                  {spoordleDone && spoordleToday ? (
                    <div className="mt-5 max-w-md rounded-xl border border-black/5 bg-white/80 p-3.5 dark:border-white/10 dark:bg-[#0B1220]/70">
                      <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                        <span className={doneTextClass}>
                          {spoordleToday.score.toLocaleString('nl-NL')} /{' '}
                          {spoordleToday.maxScore.toLocaleString('nl-NL')} pt
                        </span>
                        <span className="text-[#526075] dark:text-[#94A3B8]">{spoordlePct}%</span>
                      </div>
                      <div
                        className={`mt-2 h-2 w-full overflow-hidden rounded-full ${doneBarTrackClass}`}
                      >
                        <div
                          className={`h-full rounded-full transition-all ${doneBarFillClass}`}
                          style={{ width: `${spoordlePct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#526075] dark:text-[#94A3B8]">
                      <span>{t.notPlayed}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {prefs.lang === 'nl'
                          ? `${todaySpoordleComp.directCount} rechtstreeks · ${todaySpoordleComp.transferCount} met overstap`
                          : `${todaySpoordleComp.directCount} direct · ${todaySpoordleComp.transferCount} with transfer`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Max {todaySpoordleComp.maxScore.toLocaleString('nl-NL')} pt
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => launchDailyGame('spoordle')}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  >
                    <TrainFront className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
                    <span>
                      {spoordleDone
                        ? prefs.lang === 'nl'
                          ? 'Speel Spoor-dle opnieuw'
                          : 'Replay Spoor-dle'
                        : prefs.lang === 'nl'
                          ? 'Speel Spoor-dle'
                          : 'Play Spoor-dle'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSection('friends')}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
                  >
                    <span>
                      {prefs.lang === 'nl' ? 'Daag vrienden uit' : 'Challenge Friends'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Suspense
                  fallback={
                    <div className="flex h-56 items-center justify-center rounded-xl border border-[#DCE3EC] bg-[#EEF3FA] text-xs font-medium text-[#526075] lg:h-full lg:min-h-[250px] dark:border-[#243247] dark:bg-[#0B1220] dark:text-[#94A3B8]">
                      {prefs.lang === 'nl' ? 'Spoorkaart laden…' : 'Loading rail map…'}
                    </div>
                  }
                >
                  <RouteMap
                    route={todaySpoordlePreview}
                    revealed={false}
                    colorblind={prefs.colorblind}
                    lang={prefs.lang}
                    compact
                    className="h-56 lg:h-full lg:min-h-[250px]"
                  />
                </Suspense>
              </div>
            </section>

            {/* Side-by-Side Daily Challenges: Mini Daily 5 vs Full Daily Gauntlet */}
            <section
              aria-labelledby="daily-challenges-heading"
              data-testid="daily-challenges-section"
              className="mb-10"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="daily-challenges-heading"
                  className="font-display text-2xl font-bold tracking-tight text-[#0F1B2D] dark:text-white"
                >
                  {t.dailyChallenges}
                </h2>
                <span className="text-xs text-[#526075] dark:text-[#94A3B8]">
                  {prefs.lang === 'nl'
                    ? 'Voortgang telt automatisch mee voor beide uitdagingen'
                    : 'Progress syncs automatically across both challenges'}
                </span>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
                {/* Card 1: Kleine Daily 5 / Mini Daily 5 */}
                <div
                  data-testid="mini-daily-card"
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
                    miniDone
                      ? prefs.colorblind
                        ? 'border-[#0072B2]/45 bg-[#EFF6FF] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70'
                        : 'border-[#0D9488]/45 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70'
                      : 'border-[#D4DCE6] bg-white dark:border-[#243247] dark:bg-[#111B2E]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                        {prefs.lang === 'nl'
                          ? `5 spellen · ca. 5 min · Wisselende dagmix`
                          : `5 games · ~5 min · Rotating daily mix`}
                      </p>
                      {miniDone && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${doneBadgeClass}`}
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          {t.completed}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          miniDone
                            ? doneIconClass
                            : 'bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]'
                        }`}
                      >
                        <Zap className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-xl font-bold tracking-tight text-[#0F1B2D] dark:text-white">
                        {t.miniDaily}
                      </h3>
                    </div>

                    {/* Today's 5 Rotating Games List */}
                    <ol className="mt-4 divide-y divide-[#EDF1F6] border-y border-[#EDF1F6] dark:divide-[#1E293B] dark:border-[#1E293B]">
                      {todayMiniDailyGames.map((game, idx) => {
                        const progress = todayMap[game.id];
                        const isDone = progress?.status === 'completed';
                        return (
                          <li key={game.id}>
                            <button
                              type="button"
                              onClick={() => launchDailyGame(game.id)}
                              className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm transition-colors hover:text-[#003082] dark:hover:text-[#93C5FD]"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold tabular-nums ${
                                    isDone
                                      ? doneBadgeClass
                                      : 'bg-[#F1F5F9] text-[#526075] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                                  }`}
                                >
                                  {isDone ? (
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    idx + 1
                                  )}
                                </span>
                                <span
                                  className={`truncate font-medium ${
                                    isDone
                                      ? 'text-[#526075] dark:text-[#94A3B8]'
                                      : 'text-[#0F1B2D] dark:text-[#F1F5F9]'
                                  }`}
                                >
                                  {getGameName(game, prefs.lang)}
                                </span>
                              </span>
                              <span
                                className={`shrink-0 font-mono text-xs tabular-nums ${
                                  isDone
                                    ? `${doneTextClass} font-semibold`
                                    : 'text-[#64748B] dark:text-[#94A3B8]'
                                }`}
                              >
                                {isDone && progress
                                  ? `${progress.score.toLocaleString()} pts`
                                  : `Max ${game.maxScore.toLocaleString()}`}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    {/* Mini Daily Progress Bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                        <span className={miniDone ? doneTextClass : 'text-[#0F1B2D] dark:text-[#F1F5F9]'}>
                          {miniCompletedCount} / {todayMiniDailyGames.length}{' '}
                          {prefs.lang === 'nl' ? 'voltooid' : 'completed'}
                        </span>
                        <span className="text-[#526075] dark:text-[#94A3B8]">
                          {miniEarnedScore.toLocaleString()} / {miniTotalMaxScore.toLocaleString()} pts
                        </span>
                      </div>
                      <div
                        className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${
                          miniDone ? doneBarTrackClass : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                          style={{ width: `${miniCompletionPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={startMiniDaily}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <span>
                        {miniDone
                          ? prefs.lang === 'nl'
                            ? 'Bekijk Kleine Daily Uitslag'
                            : 'View Mini Daily Summary'
                          : miniCompletedCount > 0
                            ? prefs.lang === 'nl'
                              ? `Ga verder (nog ${todayMiniDailyGames.length - miniCompletedCount})`
                              : `Continue Mini Daily (${todayMiniDailyGames.length - miniCompletedCount} left)`
                            : prefs.lang === 'nl'
                              ? 'Start Kleine Daily 5'
                              : 'Start Mini Daily 5'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Card 2: Full Daily Gauntlet (17 Games) */}
                <div
                  data-testid="full-gauntlet-card"
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
                    completedTodayCount === GAMES_CATALOG.length
                      ? prefs.colorblind
                        ? 'border-[#0072B2]/45 bg-[#EFF6FF] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70'
                        : 'border-[#0D9488]/45 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70'
                      : 'border-[#D4DCE6] bg-white dark:border-[#243247] dark:bg-[#111B2E]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                        {prefs.lang === 'nl'
                          ? `Alle ${GAMES_CATALOG.length} spellen · Volledige dagmarathon`
                          : `All ${GAMES_CATALOG.length} games · Full daily challenge`}
                      </p>
                      {completedTodayCount === GAMES_CATALOG.length && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${doneBadgeClass}`}
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          {t.completed}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          completedTodayCount === GAMES_CATALOG.length
                            ? doneIconClass
                            : 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#451A03]/70 dark:text-[#FBBF24]'
                        }`}
                      >
                        <Trophy className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-xl font-bold tracking-tight text-[#0F1B2D] dark:text-white">
                        {t.dailyGauntlet}
                      </h3>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#526075] dark:text-[#CBD5E1]">
                      {prefs.lang === 'nl'
                        ? 'Speel alle openstaande aardrijkskundespellen van vandaag achter elkaar — van Spoor-dle en Klimaatdetective tot Fysische Atlas en Tegenvoeter Jager — met één volledige uitslagkaart.'
                        : 'Chain every unplayed geography puzzle back-to-back — from Spoor-dle and Climate Detective to Physical Atlas and Antipode Hunter — with one complete daily summary card.'}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[#EDF1F6] py-3.5 dark:border-[#1E293B]">
                      <div>
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {prefs.lang === 'nl' ? 'Nog te spelen' : 'Remaining today'}
                        </div>
                        <div className="mt-0.5 font-mono text-lg font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                          {GAMES_CATALOG.length - completedTodayCount}{' '}
                          <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                            / {GAMES_CATALOG.length}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {prefs.lang === 'nl' ? 'Dagscore tot nu toe' : 'Today’s score'}
                        </div>
                        <div className="mt-0.5 font-mono text-lg font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                          {fullEarnedScore.toLocaleString()}{' '}
                          <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                            / {fullTotalMaxScore.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Full Marathon Progress Bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                        <span
                          className={
                            completedTodayCount === GAMES_CATALOG.length
                              ? doneTextClass
                              : 'text-[#0F1B2D] dark:text-[#F1F5F9]'
                          }
                        >
                          {completedTodayCount} / {GAMES_CATALOG.length}{' '}
                          {prefs.lang === 'nl' ? 'voltooid' : 'completed'}
                        </span>
                        <span className="text-[#526075] dark:text-[#94A3B8]">
                          {dailyCompletionPct}%
                        </span>
                      </div>
                      <div
                        className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${
                          completedTodayCount === GAMES_CATALOG.length
                            ? doneBarTrackClass
                            : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                          style={{ width: `${dailyCompletionPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={
                        completedTodayCount === GAMES_CATALOG.length
                          ? () => {
                              setGauntletDate(today);
                              setSummaryModalMode('full');
                            }
                          : startDailyGauntlet
                      }
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#003082] bg-white px-5 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                    >
                      <span>
                        {completedTodayCount === GAMES_CATALOG.length
                          ? prefs.lang === 'nl'
                            ? 'Bekijk Marathon Uitslag'
                            : 'View Gauntlet Summary'
                          : completedTodayCount > 0
                            ? prefs.lang === 'nl'
                              ? `Ga verder met Marathon (nog ${GAMES_CATALOG.length - completedTodayCount})`
                              : `Continue Gauntlet (${GAMES_CATALOG.length - completedTodayCount} left)`
                            : prefs.lang === 'nl'
                              ? 'Start Volledige Marathon'
                              : 'Start Full Gauntlet'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Global Geography Games Grid */}
            <section aria-labelledby="global-games-heading">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2
                    id="global-games-heading"
                    className="font-display text-2xl font-bold tracking-tight text-[#0F1B2D] dark:text-white"
                  >
                    {t.globalSuite}
                  </h2>
                  <span className="font-mono text-xs font-semibold text-[#526075] tabular-nums dark:text-[#94A3B8]">
                    {completedTodayCount} / {GAMES_CATALOG.length}{' '}
                    {prefs.lang === 'nl' ? 'voltooid' : 'completed'} ({dailyCompletionPct}%)
                  </span>
                </div>
              </div>

              {/* Overall Daily Completion Progress Bar */}
              <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                  style={{ width: `${dailyCompletionPct}%` }}
                />
              </div>

              {/* 5-Category Filter Bar */}
              <div
                data-testid="hub-category-filters"
                className="mb-6 flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label={prefs.lang === 'nl' ? 'Filter op categorie' : 'Filter by category'}
              >
                {GAME_CATEGORIES.map((cat) => {
                  const active = hubCategory === cat.id;
                  const count =
                    cat.id === 'all'
                      ? GAMES_CATALOG.length - 1
                      : GAMES_CATALOG.filter((g) => g.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHubCategory(cat.id)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#003082] bg-[#003082] text-white dark:border-[#2563EB] dark:bg-[#2563EB]'
                          : 'border-[#D4DCE6] bg-white text-[#334155] hover:border-[#003082] hover:text-[#003082] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#CBD5E1] dark:hover:border-[#60A5FA] dark:hover:text-white'
                      }`}
                    >
                      <span>{prefs.lang === 'nl' ? cat.labelNl : cat.labelEn}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-white/80' : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Unplayed Dailies First */}
              {unplayedGlobalGames.length > 0 ? (
                <div
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  data-testid="unplayed-games-grid"
                >
                  {unplayedGlobalGames.map((game) => {
                    const Icon = GAME_ICONS[game.id];
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => launchDailyGame(game.id)}
                        className="group flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 text-left transition-all hover:border-[#003082] hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:border-[#243247] dark:bg-[#111B2E] dark:hover:border-[#60A5FA]"
                      >
                        <div>
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] transition-colors group-hover:bg-[#003082] group-hover:text-white dark:bg-[#1E3A5F] dark:text-[#93C5FD] dark:group-hover:bg-[#2563EB] dark:group-hover:text-white">
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                              {t.notPlayed}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                            {getGameName(game, prefs.lang)}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                            {prefs.lang === 'nl' ? game.subtitleNl : game.subtitleEn}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#EDF1F6] pt-3 text-xs font-semibold text-[#003082] dark:border-[#1E293B] dark:text-[#93C5FD]">
                          <span>{t.playDaily}</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  className={`mb-6 flex items-center gap-3 rounded-2xl border p-5 ${
                    prefs.colorblind
                      ? 'border-[#0072B2]/45 bg-[#EFF6FF] text-[#0072B2] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70 dark:text-[#7DD3FC]'
                      : 'border-[#0D9488]/45 bg-[#F2FBF7] text-[#047857] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70 dark:text-[#5EEAD4]'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${doneBadgeClass}`}
                  >
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-base font-bold text-[#0F1B2D] dark:text-white">
                      {hubCategory === 'all'
                        ? prefs.lang === 'nl'
                          ? 'Alle dagelijkse spellen voltooid!'
                          : 'All daily geography games completed!'
                        : prefs.lang === 'nl'
                          ? 'Alle spellen in deze categorie zijn vandaag voltooid!'
                          : 'All games in this category completed today!'}
                    </p>
                    <p className="text-xs text-[#526075] dark:text-[#CBD5E1]">
                      {prefs.lang === 'nl'
                        ? 'Speel het Archief of Oefenen om door te gaan, of bekijk je scores hieronder.'
                        : 'Head to Archive or Practice for more, or revisit today’s completed puzzles below.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Completed Today Section (Automatically Moved to Bottom) */}
              {completedGlobalGames.length > 0 && (
                <div className="mt-8" data-testid="completed-games-section">
                  <div className="mb-4 flex items-center gap-2.5 border-t border-[#DCE3EC] pt-6 dark:border-[#1E293B]">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md ${doneBadgeClass}`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                      {prefs.lang === 'nl'
                        ? `Vandaag voltooid (${completedGlobalGames.length})`
                        : `Completed Today (${completedGlobalGames.length})`}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {completedGlobalGames.map((game) => {
                      const Icon = GAME_ICONS[game.id];
                      const progress = todayMap[game.id]!;
                      const maxPts = progress.maxScore || game.maxScore;
                      const pct =
                        maxPts > 0
                          ? Math.min(100, Math.round((progress.score / maxPts) * 100))
                          : 100;

                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => launchDailyGame(game.id)}
                          data-completed="true"
                          className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] ${doneSurfaceClass}`}
                        >
                          <div>
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <div
                                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${doneIconClass}`}
                              >
                                <Icon className="h-5 w-5" aria-hidden="true" />
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${doneBadgeClass}`}
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>{t.completed}</span>
                              </span>
                            </div>

                            <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                              {getGameName(game, prefs.lang)}
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-[#526075] dark:text-[#CBD5E1]">
                              {prefs.lang === 'nl' ? game.subtitleNl : game.subtitleEn}
                            </p>

                            {/* Score Progress Bar */}
                            <div className="mt-4">
                              <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                                <span className={doneTextClass}>
                                  {progress.score.toLocaleString()} / {maxPts.toLocaleString()} pts
                                </span>
                                <span className="text-[#526075] dark:text-[#94A3B8]">{pct}%</span>
                              </div>
                              <div
                                className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${doneBarTrackClass}`}
                              >
                                <div
                                  className={`h-full rounded-full transition-all ${doneBarFillClass}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div
                            className={`mt-4 flex items-center justify-between border-t border-black/10 pt-3 text-xs font-semibold dark:border-white/10 ${doneTextClass}`}
                          >
                            <span>{t.replayView}</span>
                            <ArrowRight
                              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
        </Suspense>
      </main>

      {/* Global Statistics, Streak Freeze & Static Backup Modal */}
      {showGlobalStats && (
        <Suspense fallback={null}>
          <GlobalStatsModal
            lang={prefs.lang}
            dailyProgress={dailyProgress}
            today={today}
            onClose={() => setShowGlobalStats(false)}
            onImported={(data) => {
              setDailyProgress(data.dailyProgress ?? loadDailyProgress());
              setPrefs(data.prefs ?? loadPrefs());
              setProfile(data.profile ?? loadProfile());
            }}
          />
        </Suspense>
      )}

      {/* Mini Daily 5 & Full Daily Gauntlet Combined Summary Modal */}
      {summaryModalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={summaryModalMode === 'mini' ? t.miniDailyComplete : t.gauntletComplete}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243247] dark:bg-[#111B2E]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D] dark:text-white">
                {summaryModalMode === 'mini' ? t.miniDailyComplete : t.gauntletComplete}
              </h2>
              <button
                type="button"
                aria-label={prefs.lang === 'nl' ? 'Sluit uitslag' : 'Close summary'}
                onClick={() => setSummaryModalMode(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#526075] dark:text-[#CBD5E1]">
              {summaryModalMode === 'mini' ? t.miniDailySubtitle : t.gauntletSubtitle}
            </p>

            <pre className="mt-4 max-h-[55vh] overflow-auto rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-4 font-mono text-xs leading-relaxed text-[#0F1B2D] dark:border-[#243247] dark:bg-[#0B1220] dark:text-[#E2E8F0]">
              {summaryModalMode === 'mini' ? miniShareText : gauntletShareText}
            </pre>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              {summaryModalMode === 'mini' &&
                summaryDate === today &&
                completedTodayCount < GAMES_CATALOG.length && (
                  <button
                    type="button"
                    onClick={startDailyGauntlet}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
                  >
                    <span>
                      {prefs.lang === 'nl'
                        ? `Doorgaan met Marathon (nog ${GAMES_CATALOG.length - completedTodayCount})`
                        : `Continue Full Gauntlet (${GAMES_CATALOG.length - completedTodayCount} left)`}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              <button
                type="button"
                onClick={() => {
                  const isMini = summaryModalMode === 'mini';
                  const ids = isMini
                    ? generateMiniDailyGames(summaryDate)
                    : GAMES_CATALOG.map((g) => g.id);
                  const games = ids
                    .map((id) => GAMES_CATALOG.find((g) => g.id === id)!)
                    .filter(Boolean);
                  const total = games.reduce((s, g) => s + (summaryDayMap[g.id]?.score ?? 0), 0);
                  const max = games.reduce(
                    (s, g) => s + (summaryDayMap[g.id]?.maxScore ?? g.maxScore),
                    0
                  );
                  const rows = games.slice(0, 8).map((g) => {
                    const sc = summaryDayMap[g.id]?.score ?? 0;
                    const mx = summaryDayMap[g.id]?.maxScore ?? g.maxScore;
                    const icon = sc >= mx * 0.8 ? '🟩' : sc >= mx * 0.4 ? '🟨' : '⬜';
                    return `${icon} ${getGameName(g, prefs.lang)}: ${sc.toLocaleString('nl-NL')}`;
                  });
                  void downloadOrShareScoreCardPng(
                    {
                      title: isMini ? t.miniDaily : t.dailyGauntlet,
                      subtitle: summaryDate,
                      headline: isMini ? t.miniDailyComplete : t.gauntletComplete,
                      score: total,
                      maxScore: max,
                      rows,
                      accentColor: '#FFC917',
                      lang: prefs.lang,
                    },
                    `dailyglobe-${isMini ? 'mini5' : 'marathon'}-${summaryDate}.png`
                  );
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
              >
                <Download className="h-4 w-4" />
                <span>{prefs.lang === 'nl' ? 'Deel als PNG' : 'Save PNG'}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const text = summaryModalMode === 'mini' ? miniShareText : gauntletShareText;
                  try {
                    await navigator.clipboard.writeText(text);
                  } catch {
                    // ignore
                  }
                  setCopiedGauntlet(true);
                  setTimeout(() => setCopiedGauntlet(false), 2000);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                {copiedGauntlet ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedGauntlet ? t.copied : t.shareResult}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline status toast indicator */}
      <OfflineIndicator lang={prefs.lang} />
    </div>
  );
}
