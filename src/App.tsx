import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CalendarDays,
  Check,
  Copy,
  Download,
  Dumbbell,
  Flame,
  Home,
  Keyboard,
  QrCode,
  RefreshCw,
  Search,
  Share2,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  TrainFront,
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
  Users,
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
  GameCategory,
  GameCategoryFilter,
  GameId,
  UI_TEXT,
  getGameFormat,
  getGameName,
} from './data/i18n';
import {
  DAILY_GAME_MAX_SCORE,
  RegionFilter,
  buildGauntletShareCard,
  generateMiniDailyGames,
  getSpoordleDayNumber,
  isDutchGame,
  normalizeDailyScore,
  normalizeStoredGameScore,
} from './engine/hubHelpers';
import { getTodayDateString } from './engine/geoMath';
import {
  DailyProgressMap,
  PlayerProfile,
  UserPrefs,
  computeGlobalStats,
  computeStreakInfo,
  loadDailyProgress,
  loadPrefs,
  loadProfile,
  prefetchNext7DaysOffline,
  saveDailyResult,
  savePrefs,
  saveProfile,
} from './utils/storage';
import { getPassportQuickSummary, loadAtlasPassport } from './utils/passportStorage';
import {
  canNativeShareText,
  copyTextToClipboard,
  getGameShareUrl,
  shareTextNatively,
} from './utils/shareUtils';
import {
  claimNewMilestones,
  evaluateProgression,
  loadMilestoneMeta,
  recordHardModeClear,
} from './engine/progressionLogic';
import { playRankUp } from './utils/sound';
import type { SpoordleFriendChallenge } from './components/games/SpoordleGame';
import { HeaderSettingsMenu } from './components/HeaderSettingsMenu';
import { SiteFooter } from './components/SiteFooter';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useGameHotkeys } from './hooks/useGameHotkeys';
import { applyPageSeoMeta, buildPageSeoMeta } from './utils/seo';
import {
  getGamePath,
  getPassportPath,
  getSectionPath,
  getTypingQuizPath,
  parseRouteFromLocation,
  pushRoutePath,
} from './utils/router';
import { downloadOrShareScoreCardPng } from './utils/scoreCardPng';
import {
  buildChallengeInviteMessage,
  buildCustomPlaylistUrl,
  buildStaticChallengeUrl,
} from './engine/multiplayerTypes';
import { ChallengeShareModal, ChallengeShareModalPayload } from './components/ChallengeShareModal';
import { GameSessionProvider } from './components/GameSessionContext';
import {
  TypingQuizChallenge,
  TypingQuizMode,
  TypingQuizScope,
  decodeTypingChallenge,
} from './engine/typingQuizCodec';

// Lazy-loaded route & game bundles for fast static initial load
const TypingQuizPractice = lazy(() =>
  import('./components/TypingQuizPractice').then((m) => ({ default: m.TypingQuizPractice }))
);
const AtlasPassportView = lazy(() =>
  import('./components/AtlasPassportView').then((m) => ({ default: m.AtlasPassportView }))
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
const NlProvincesGame = lazy(() =>
  import('./components/games/NlProvincesGame').then((m) => ({ default: m.NlProvincesGame }))
);
const WorldLandmarksGame = lazy(() =>
  import('./components/games/WorldLandmarksGame').then((m) => ({ default: m.WorldLandmarksGame }))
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
  nlprovinces: Building2,
  landmarks: Sparkles,
};

const REGION_NL_LABELS: Record<RegionFilter, string> = {
  World: 'Wereld',
  Europe: 'Europa',
  Netherlands: 'Nederland',
};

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

const MidnightCountdown: React.FC = () => {
  const [value, setValue] = useState(() => getTimeToMidnight());
  useEffect(() => {
    const id = window.setInterval(() => setValue(getTimeToMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <>{value}</>;
};

function resolveBootFromLocation(
  today: string,
  pathname: string,
  search: string
): {
  section: TopSection;
  activeSession: ActiveGameSession | null;
  gauntletQueue: GameId[] | null;
  gauntletMode: GauntletMode;
  initialStaticChallenge: string | null;
  initialCustomPlaylist: string | null;
  openPlaylistBuilder: boolean;
  activeTypingQuiz: {
    mode: TypingQuizMode;
    scope: TypingQuizScope;
    challenge: TypingQuizChallenge | null;
  } | null;
  showPassport: boolean;
  langOverride: 'nl' | 'en' | null;
} {
  const parsed = parseRouteFromLocation(pathname, search);
  let activeTypingQuiz: {
    mode: TypingQuizMode;
    scope: TypingQuizScope;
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
    initialStaticChallenge: parsed.staticChallengeToken,
    initialCustomPlaylist: parsed.customPlaylistToken,
    openPlaylistBuilder: parsed.openPlaylistBuilder,
    activeTypingQuiz,
    showPassport: parsed.passport && !activeTypingQuiz,
    langOverride: parsed.langOverride,
  };

  if (parsed.spoordleChallenge) {
    const ch = parsed.spoordleChallenge;
    return {
      ...base,
      showPassport: false,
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
      showPassport: false,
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
        showPassport: false,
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
  const [today, setToday] = useState<string>(() => getTodayDateString());
  const initialBoot = useMemo(() => getInitialUrlBoot(getTodayDateString()), []);

  // Automatically roll over today's date if the tab stays open past midnight
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = getTodayDateString();
      setToday((prev) => {
        if (prev === current) return prev;
        setGauntletDate((gd) => (gd === prev ? current : gd));
        return current;
      });
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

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
  const [initialStaticChallenge, setInitialStaticChallenge] = useState<string | null>(
    initialBoot.initialStaticChallenge
  );
  const [initialCustomPlaylist, setInitialCustomPlaylist] = useState<string | null>(
    initialBoot.initialCustomPlaylist
  );
  const [openPlaylistBuilder, setOpenPlaylistBuilder] = useState<boolean>(
    initialBoot.openPlaylistBuilder
  );
  const [activeTypingQuiz, setActiveTypingQuiz] = useState<{
    mode: TypingQuizMode;
    scope: TypingQuizScope;
    challenge: TypingQuizChallenge | null;
  } | null>(initialBoot.activeTypingQuiz);
  const [showPassport, setShowPassport] = useState<boolean>(initialBoot.showPassport);
  const [passportSummary, setPassportSummary] = useState(() => getPassportQuickSummary());
  const [hubCategory, setHubCategory] = useState<GameCategoryFilter>('all');
  const [hubSearch, setHubSearch] = useState('');
  const [hubUnplayedOnly, setHubUnplayedOnly] = useState(false);
  const [searchHighlighted, setSearchHighlighted] = useState(false);
  const [reviewCompletedGameId, setReviewCompletedGameId] = useState<GameId | null>(null);
  const [copiedReview, setCopiedReview] = useState(false);
  const [hubChallengeModalPayload, setHubChallengeModalPayload] =
    useState<ChallengeShareModalPayload | null>(null);
  const [showGlobalStats, setShowGlobalStats] = useState(false);
  const [statsInitialTab, setStatsInitialTab] = useState<'overview' | 'ranks' | 'transfer'>('overview');
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [progressionVersion, setProgressionVersion] = useState(0);
  const [milestoneToast, setMilestoneToast] = useState<{
    title: string;
    subtitle: string;
    kind: 'rank' | 'badge';
  } | null>(null);
  const hasMountedRouteRef = useRef(false);
  const skipNextPushRef = useRef(false);
  const gamesSectionRef = useRef<HTMLElement>(null);
  const hubSearchInputRef = useRef<HTMLInputElement>(null);
  const searchFocusTimerRef = useRef<number | null>(null);
  const searchHighlightTimerRef = useRef<number | null>(null);

  const t = UI_TEXT[prefs.lang];
  const isDark = prefs.theme === 'dark';

  const focusGamePicker = () => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    gamesSectionRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    if (searchFocusTimerRef.current !== null) {
      window.clearTimeout(searchFocusTimerRef.current);
    }
    searchFocusTimerRef.current = window.setTimeout(
      () => {
        hubSearchInputRef.current?.focus({ preventScroll: true });
        hubSearchInputRef.current?.select();
      },
      reducedMotion ? 0 : 260
    );
    setSearchHighlighted(true);
    if (searchHighlightTimerRef.current !== null) {
      window.clearTimeout(searchHighlightTimerRef.current);
    }
    searchHighlightTimerRef.current = window.setTimeout(() => {
      setSearchHighlighted(false);
    }, 1400);
  };

  useEffect(() => {
    return () => {
      if (searchFocusTimerRef.current !== null) {
        window.clearTimeout(searchFocusTimerRef.current);
      }
      if (searchHighlightTimerRef.current !== null) {
        window.clearTimeout(searchHighlightTimerRef.current);
      }
    };
  }, []);

  // Keep Atlas Passport summary live when any country game or typing quiz records mastery
  useEffect(() => {
    const refreshPassport = () => {
      setPassportSummary(getPassportQuickSummary());
      setProgressionVersion((v) => v + 1);
    };
    window.addEventListener('dailyglobe:passport-updated', refreshPassport);
    return () => window.removeEventListener('dailyglobe:passport-updated', refreshPassport);
  }, []);

  // Sync light/dark theme onto <html> and mobile browser theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B1220' : '#003082');
    }
  }, [isDark]);

  // Global '?' Keyboard Shortcuts modal toggle (ignores active text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      } else if (e.key === 'Escape' && showShortcutsModal) {
        setShowShortcutsModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showShortcutsModal]);

  // Auto-dismiss milestone toast
  useEffect(() => {
    if (!milestoneToast) return;
    const timer = window.setTimeout(() => setMilestoneToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [milestoneToast]);

  // Close summary or review modal on Escape
  useGameHotkeys({
    enabled: Boolean(summaryModalMode || reviewCompletedGameId),
    onEscape: () => {
      setSummaryModalMode(null);
      setReviewCompletedGameId(null);
    },
  });

  // Sync browser URL via history.pushState so Back/Forward and clean share links work naturally
  useEffect(() => {
    if (!hasMountedRouteRef.current) {
      hasMountedRouteRef.current = true;
      // Preserve incoming challenge/playlist query params on first paint; otherwise normalize clean path
      if (
        !initialBoot.initialStaticChallenge &&
        !initialBoot.initialCustomPlaylist &&
        !initialBoot.activeSession?.spoordleChallenge &&
        !initialBoot.activeTypingQuiz?.challenge
      ) {
        const target = activeSession
          ? getGamePath(activeSession.gameId)
          : activeTypingQuiz
            ? getTypingQuizPath(activeTypingQuiz.mode)
            : showPassport
              ? getPassportPath()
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
        : showPassport
          ? getPassportPath()
          : getSectionPath(section);
    pushRoutePath(nextPath, false);
  }, [section, activeSession?.gameId, activeTypingQuiz?.mode, showPassport]);

  // Listen to browser/phone Back & Forward (popstate)
  useEffect(() => {
    const onPopState = () => {
      skipNextPushRef.current = true;
      const boot = resolveBootFromLocation(today, window.location.pathname, window.location.search);
      setSection(boot.section);
      setActiveSession(boot.activeSession);
      setActiveTypingQuiz(boot.activeTypingQuiz);
      setShowPassport(boot.showPassport);
      setGauntletQueue(boot.gauntletQueue);
      setGauntletMode(boot.gauntletMode);
      setInitialStaticChallenge(boot.initialStaticChallenge);
      setInitialCustomPlaylist(boot.initialCustomPlaylist);
      setOpenPlaylistBuilder(boot.openPlaylistBuilder);
      setSummaryModalMode(null);
      setReviewCompletedGameId(null);
      setShowGlobalStats(false);
      setShowShortcutsModal(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [today]);

  // Sync dynamic SEO title, description, OpenGraph, Twitter & canonical URL on route/language changes
  useEffect(() => {
    if (activeTypingQuiz) {
      const m = activeTypingQuiz.mode;
      document.title =
        prefs.lang === 'nl'
          ? m === 'countries'
            ? 'Alle 197 Landen Typen — Oefenmodus met Timer | dailyglobe.nl'
            : m === 'capitals'
              ? 'Alle 197 Hoofdsteden Typen — Oefenmodus met Timer | dailyglobe.nl'
              : 'Alle 197 Vlaggen Quiz — Oefenmodus met Timer | dailyglobe.nl'
          : m === 'countries'
            ? 'Type All 197 World Countries — Timed Practice | dailyglobe.nl'
            : m === 'capitals'
              ? 'Type All 197 World Capitals — Timed Practice | dailyglobe.nl'
              : 'All 197 World Flags Quiz — Timed Practice | dailyglobe.nl';
      return;
    }
    applyPageSeoMeta(
      buildPageSeoMeta({
        section: showPassport ? 'passport' : section,
        gameId: activeSession?.gameId ?? null,
        lang: prefs.lang,
        origin: 'https://dailyglobe.nl',
      })
    );
  }, [section, activeSession?.gameId, activeTypingQuiz?.mode, showPassport, prefs.lang]);

  // Defer 7-day offline prefetch to browser idle time so initial paint stays instant
  useEffect(() => {
    let cancelled = false;
    const runPrefetch = () => {
      if (cancelled) return;
      void prefetchNext7DaysOffline(today);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(runPrefetch, { timeout: 2500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(runPrefetch, 1800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [today]);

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

  const progression = useMemo(
    () =>
      evaluateProgression({
        dailyProgress,
        stats: computeGlobalStats(dailyProgress, today),
        passport: loadAtlasPassport(),
        meta: loadMilestoneMeta(),
        todayStr: today,
      }),
    [dailyProgress, today, passportSummary.discoveredCount, progressionVersion]
  );

  const openStatsTab = (tab: 'overview' | 'ranks' | 'transfer') => {
    setStatsInitialTab(tab);
    setShowGlobalStats(true);
  };

  const evaluateAndCelebrateMilestones = (nextProgress: DailyProgressMap) => {
    const summary = evaluateProgression({
      dailyProgress: nextProgress,
      stats: computeGlobalStats(nextProgress, today),
      passport: loadAtlasPassport(),
      meta: loadMilestoneMeta(),
      todayStr: today,
    });
    const { newBadges, rankedUpTo } = claimNewMilestones(summary);
    setProgressionVersion((v) => v + 1);
    if (rankedUpTo) {
      playRankUp(prefs.soundEnabled);
      setMilestoneToast({
        kind: 'rank',
        title:
          prefs.lang === 'nl'
            ? `Rang omhoog · Niveau ${rankedUpTo.level}`
            : `Rank Up · Level ${rankedUpTo.level}`,
        subtitle: prefs.lang === 'nl' ? rankedUpTo.titleNl : rankedUpTo.titleEn,
      });
    } else if (newBadges.length > 0) {
      playRankUp(prefs.soundEnabled);
      const first = newBadges[0];
      setMilestoneToast({
        kind: 'badge',
        title:
          prefs.lang === 'nl'
            ? newBadges.length > 1
              ? `${newBadges.length} onderscheidingen ontgrendeld!`
              : 'Onderscheiding ontgrendeld!'
            : newBadges.length > 1
              ? `${newBadges.length} Badges Unlocked!`
              : 'Badge Unlocked!',
        subtitle: prefs.lang === 'nl' ? first.titleNl : first.titleEn,
      });
    }
  };

  const handleToggleHardMode = () => {
    updatePrefs({ hardMode: !prefs.hardMode });
  };

  // Lightweight daily metadata (zero heavy route/country imports on the landing bundle)
  const todaySpoordleDayNum = useMemo(() => getSpoordleDayNumber(today), [today]);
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
  const miniEarnedScore = todayMiniDailyGames.reduce((sum, g) => {
    const rec = todayMap[g.id];
    if (rec?.status !== 'completed') return sum;
    return sum + normalizeDailyScore(rec.score, rec.maxScore || g.maxScore);
  }, 0);
  const miniTotalMaxScore = todayMiniDailyGames.length * DAILY_GAME_MAX_SCORE;
  const fullEarnedScore = GAMES_CATALOG.reduce((sum, g) => {
    const rec = todayMap[g.id];
    if (rec?.status !== 'completed') return sum;
    return sum + normalizeDailyScore(rec.score, rec.maxScore || g.maxScore);
  }, 0);
  const fullTotalMaxScore = GAMES_CATALOG.length * DAILY_GAME_MAX_SCORE;

  const launchDailyGame = (gameId: GameId) => {
    setShowPassport(false);
    setActiveTypingQuiz(null);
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
    setShowPassport(false);
    setActiveTypingQuiz(null);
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
    setShowPassport(false);
    setActiveTypingQuiz(null);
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
    setShowPassport(false);
    setActiveTypingQuiz(null);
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
    setShowPassport(false);
    setActiveTypingQuiz(null);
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
    setShowPassport(false);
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
    const isHard = Boolean(prefs.hardMode);
    if (isHard) {
      recordHardModeClear(gameId);
    }
    const updated = saveDailyResult({
      gameId,
      date: dateKey,
      status: 'completed',
      score,
      maxScore,
      emojiRows,
      completedAt: Date.now(),
      hardMode: isHard,
    });
    setDailyProgress(updated);
    evaluateAndCelebrateMilestones(updated);
  };

  const handleGameComplete = (score: number, maxScore: number, emojiRows: string[]) => {
    if (!activeSession) return;
    if (activeSession.dateKey) {
      syncGameResultForDate(activeSession.gameId, activeSession.dateKey, score, maxScore, emojiRows);
    } else if (prefs.hardMode) {
      recordHardModeClear(activeSession.gameId);
      evaluateAndCelebrateMilestones(dailyProgress);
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
      if (entry && entry.status === 'completed') {
        scores.push(normalizeStoredGameScore(gameId, entry.score, entry.maxScore).score);
      }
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

  const openMiniDailyChallengeModal = (dateStr: string, defaultClassroomMode = false) => {
    const ids = generateMiniDailyGames(dateStr);
    const dayMap = dailyProgress[dateStr] ?? {};
    const games = ids.map((id) => GAMES_CATALOG.find((g) => g.id === id)!).filter(Boolean);
    const roundScores = games.map((g) => {
      const rec = dayMap[g.id];
      return rec?.status === 'completed'
        ? normalizeDailyScore(rec.score, rec.maxScore || g.maxScore)
        : 0;
    });
    const totalScore = roundScores.reduce((a, b) => a + b, 0);
    const maxScore = games.length * DAILY_GAME_MAX_SCORE;
    const hasAllCompleted = games.every((g) => dayMap[g.id]?.status === 'completed');
    const title = `Mini Daily 5 · ${dateStr}`;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
    const shareUrl = buildCustomPlaylistUrl(
      {
        v: 4,
        title,
        seed: dateStr,
        games: ids,
        region: 'World',
        hardMode: Boolean(prefs.hardMode),
        exactSeed: true,
        hostName: profile.displayName,
        hostColor: profile.avatarColor,
        hostScore: hasAllCompleted ? totalScore : undefined,
        hostMaxScore: hasAllCompleted ? maxScore : undefined,
        hostRoundScores: hasAllCompleted ? roundScores : undefined,
      },
      origin
    );
    const locale = prefs.lang === 'nl' ? 'nl-NL' : 'en-US';
    const inviteMessage = buildChallengeInviteMessage({
      title,
      shareUrl,
      lang: prefs.lang,
      score: hasAllCompleted ? totalScore : undefined,
      maxScore: hasAllCompleted ? maxScore : undefined,
      hardMode: Boolean(prefs.hardMode),
    });
    setHubChallengeModalPayload({
      title,
      subtitle: prefs.lang === 'nl' ? '5 dagelijkse puzzels · Exacte reeks' : '5 daily puzzles · Exact same seeds',
      shareUrl,
      inviteMessage,
      lang: prefs.lang,
      hardMode: Boolean(prefs.hardMode),
      scoreLabel: hasAllCompleted
        ? `${profile.displayName}: ${totalScore.toLocaleString(locale)} / ${maxScore.toLocaleString(locale)} ${ptsUnit}`
        : undefined,
      defaultClassroomMode,
    });
  };

  // -------------------------------------------------------------------------
  // RENDER ACTIVE GAME VIEW
  // -------------------------------------------------------------------------
  const renderActiveGame = () => {
    if (!activeSession) return null;
    const sessionKey = `${activeSession.gameId}-${activeSession.seed}`;

    // When playing a standalone daily puzzle, find the next unplayed daily puzzle for seamless chaining
    const nextUnplayedDaily = (() => {
      if (gauntletQueue || activeSession.mode !== 'daily') return null;
      const startIdx = GAMES_CATALOG.findIndex((g) => g.id === activeSession.gameId);
      for (let offset = 1; offset < GAMES_CATALOG.length; offset++) {
        const candidate = GAMES_CATALOG[(startIdx + offset) % GAMES_CATALOG.length];
        if (todayMap[candidate.id]?.status !== 'completed') {
          return candidate;
        }
      }
      return null;
    })();

    const nextDailyLabel = nextUnplayedDaily
      ? prefs.lang === 'nl'
        ? `Volgende: ${getGameName(nextUnplayedDaily, 'nl')}`
        : `Next Daily: ${getGameName(nextUnplayedDaily, 'en')}`
      : undefined;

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
      onNextGauntlet: gauntletQueue
        ? advanceGauntlet
        : nextUnplayedDaily
          ? () => launchDailyGame(nextUnplayedDaily.id)
          : undefined,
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
        : nextUnplayedDaily
          ? {
              current: 0,
              total: 0,
              nextLabel: nextDailyLabel,
            }
          : null,
      statsSummary: getStatsForGame(activeSession.gameId),
    };

    const hardModeProps = {
      hardMode: Boolean(prefs.hardMode),
      onToggleHardMode: handleToggleHardMode,
    };

    switch (activeSession.gameId) {
      case 'spoordle':
        return (
          <SpoordleGame
            key={sessionKey}
            {...commonProps}
            gauntletProgress={gauntletQueue ? commonProps.gauntletProgress : null}
            nextDailyLabel={nextDailyLabel}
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
        return <SilhouetteGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'heatmap':
        return <HeatMapGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'borderroute':
        return <BorderRouteGame key={sessionKey} {...commonProps} />;
      case 'flagreveal':
        return <FlagRevealGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'pinpointer':
        return <MapPinpointerGame key={sessionKey} {...commonProps} {...hardModeProps} />;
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
        return <StationPinpointerGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'coordduel':
        return <CoordDuelGame key={sessionKey} {...commonProps} />;
      case 'climatedetective':
        return <ClimateDetectiveGame key={sessionKey} {...commonProps} />;
      case 'physicalatlas':
        return <PhysicalAtlasGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'antipode':
        return <AntipodeGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'nlwater':
        return <NlWaterGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'nlprovinces':
        return <NlProvincesGame key={sessionKey} {...commonProps} {...hardModeProps} />;
      case 'landmarks':
        return <WorldLandmarksGame key={sessionKey} {...commonProps} {...hardModeProps} />;
    }
  };

  // Precompute personal best score per game across all saved days
  const bestScoreByGame = useMemo(() => {
    const map: Partial<Record<GameId, number>> = {};
    Object.values(dailyProgress).forEach((day) => {
      Object.entries(day).forEach(([gid, entry]) => {
        if (entry?.status === 'completed') {
          const id = gid as GameId;
          const normalized = normalizeStoredGameScore(id, entry.score, entry.maxScore).score;
          map[id] = Math.max(map[id] ?? 0, normalized);
        }
      });
    });
    return map;
  }, [dailyProgress]);

  const ptsUnit = prefs.lang === 'nl' ? 'pt' : 'pts';
  const normalizedHubSearch = hubSearch.trim().toLowerCase();

  // Filter by category and live search query (matches NL + EN names and subtitles)
  const filteredSuitePool = useMemo(() => {
    const byCategory =
      hubCategory === 'all'
        ? GAMES_CATALOG
        : GAMES_CATALOG.filter((g) => g.category === hubCategory);
    if (!normalizedHubSearch) return byCategory;
    return byCategory.filter((g) => {
      const hay = `${g.nameNl} ${g.nameEn} ${g.subtitleNl} ${g.subtitleEn} ${g.formatNl} ${g.formatEn}`.toLowerCase();
      return hay.includes(normalizedHubSearch);
    });
  }, [hubCategory, normalizedHubSearch]);

  const unplayedGlobalGames = filteredSuitePool.filter((g) => todayMap[g.id]?.status !== 'completed');
  const completedGlobalGames = filteredSuitePool.filter((g) => todayMap[g.id]?.status === 'completed');

  const launchSurpriseDaily = () => {
    const pool =
      unplayedGlobalGames.length > 0
        ? unplayedGlobalGames
        : GAMES_CATALOG.filter((g) => todayMap[g.id]?.status !== 'completed');
    const source = pool.length > 0 ? pool : GAMES_CATALOG;
    const pick = source[Math.floor(Math.random() * source.length)];
    if (pick) launchDailyGame(pick.id);
  };

  const getCategoryIconClasses = (category: GameCategory) => {
    switch (category) {
      case 'rail':
        return 'bg-[#003082] text-[#FFC917] group-hover:bg-[#002366] dark:bg-[#1E3A5F] dark:text-[#FFC917]';
      case 'countries':
        return 'bg-[#ECFEFF] text-[#0E7490] group-hover:bg-[#0D9488] group-hover:text-white dark:bg-[#0D2A29] dark:text-[#5EEAD4] dark:group-hover:bg-[#0D9488] dark:group-hover:text-white';
      case 'science':
        return 'bg-[#EEF2FF] text-[#4338CA] group-hover:bg-[#4338CA] group-hover:text-white dark:bg-[#1E1B4B] dark:text-[#A5B4FC] dark:group-hover:bg-[#4F46E5] dark:group-hover:text-white';
      case 'maps':
      default:
        return 'bg-[#EEF3FA] text-[#003082] group-hover:bg-[#003082] group-hover:text-white dark:bg-[#1E3A5F] dark:text-[#93C5FD] dark:group-hover:bg-[#2563EB] dark:group-hover:text-white';
    }
  };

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

  const showMobileBottomNav = !activeSession && !activeTypingQuiz && !showPassport;

  const topQuickGames: GameId[] = ['spoordle', 'heatmap', 'borderroute'];

  return (
    <div
      className={`min-h-screen bg-[#F7F8FA] text-[#0F1B2D] transition-colors dark:bg-[#0B1220] dark:text-[#F1F5F9] ${
        showMobileBottomNav ? 'pb-20 md:pb-0' : ''
      }`}
    >
      {/* Strict 3-Zone Single-Row Top Bar (52px mobile / 64px desktop) */}
      <header className="sticky top-0 z-40 border-b border-[#DCE3EC] bg-white/95 backdrop-blur-xs dark:border-[#1E293B] dark:bg-[#0F172A]/95">
        <div className="mx-auto flex h-13 max-w-[1140px] items-center justify-between gap-4 px-4 sm:px-6 md:h-16 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveSession(null);
              setActiveTypingQuiz(null);
              setShowPassport(false);
              setGauntletQueue(null);
              setSection('hub');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#003082] whitespace-nowrap shrink-0 dark:text-[#93C5FD]"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 Concise Single-Line Nav Links (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {(
              [
                { id: 'hub', label: t.navHub },
                { id: 'practice', label: t.navPractice },
                { id: 'archive', label: t.navArchive },
                { id: 'friends', label: t.navFriends },
              ] as const
            ).map((item) => {
              const active = !activeSession && !activeTypingQuiz && !showPassport && section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSession(null);
                    setActiveTypingQuiz(null);
                    setShowPassport(false);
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

          {/* Zone 3: Theme + Settings + Single Primary CTA */}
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
            <HeaderSettingsMenu
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              onOpenShortcuts={() => setShowShortcutsModal(true)}
              onOpenTransfer={() => openStatsTab('transfer')}
            />
            <button
              type="button"
              onClick={startMiniDaily}
              className="hidden h-10 rounded-lg bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap shrink-0 md:inline-flex md:items-center dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              {t.miniDaily}
            </button>
          </div>
        </div>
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
          <GameSessionProvider
            value={{
              gameId: activeSession.gameId,
              seed: activeSession.seed,
              region: activeSession.region,
              playerName: profile.displayName,
              avatarColor: profile.avatarColor,
              streak,
            }}
          >
            {renderActiveGame()}
          </GameSessionProvider>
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
        ) : showPassport ? (
          <AtlasPassportView
            lang={prefs.lang}
            colorblind={prefs.colorblind}
            onBack={() => {
              setShowPassport(false);
              setSection('hub');
            }}
            onLaunchTypingQuiz={(mode, scope) => {
              setShowPassport(false);
              setActiveSession(null);
              setActiveTypingQuiz({ mode, scope, challenge: null });
            }}
          />
        ) : section === 'practice' ? (
          <PracticeView
            lang={prefs.lang}
            bestScores={bestScoreByGame}
            onLaunchPractice={launchPracticeGame}
            onLaunchTypingQuiz={(mode, scope) => {
              setShowPassport(false);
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
            initialStaticChallengeToken={initialStaticChallenge}
            initialCustomPlaylistToken={initialCustomPlaylist}
            initialOpenPlaylistBuilder={openPlaylistBuilder}
            onClearInitialStaticChallenge={() => {
              setInitialStaticChallenge(null);
              setInitialCustomPlaylist(null);
              setOpenPlaylistBuilder(false);
              if (
                typeof window !== 'undefined' &&
                /[?&](c|p|challenge|playlist)=/.test(window.location.search)
              ) {
                pushRoutePath(getSectionPath('friends'), true);
              }
            }}
            onPlaylistCompleted={() => evaluateAndCelebrateMilestones(dailyProgress)}
          />
        ) : (
          /* DAILY HUB DASHBOARD */
          <div className="mx-auto w-full max-w-[1140px] px-4 pb-12 pt-4 sm:px-6 sm:pt-5">
            {/* Quiet Unboxed Daily Meta Line */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E2E7EE] pb-3 text-xs text-[#526075] dark:border-[#1E293B] dark:text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>
                  {t.nextResetIn}{' '}
                  <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-[#F8FAFC]">
                    <MidnightCountdown />
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openStatsTab('overview')}
                  title={
                    prefs.lang === 'nl'
                      ? 'Bekijk reeks, Reeksbeschermer en statistieken'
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
                        prefs.lang === 'nl' ? 'Reeksbeschermer actief' : 'Streak Freeze active'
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
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-testid="explorer-rank-btn"
                  onClick={() => openStatsTab('ranks')}
                  title={
                    prefs.lang === 'nl'
                      ? `${progression.rank.titleNl} · ${progression.xp} XP · ${progression.unlockedCount}/${progression.totalBadges} onderscheidingen`
                      : `${progression.rank.titleEn} · ${progression.xp} XP · ${progression.unlockedCount}/${progression.totalBadges} badges`
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[#0F1B2D] transition-colors hover:text-[#003082] whitespace-nowrap dark:text-[#F1F5F9] dark:hover:text-[#FFC917]"
                >
                  <Award className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {prefs.lang === 'nl' ? 'N' : 'L'}
                    {progression.rank.level}
                  </span>
                  <span className="hidden sm:inline">
                    {prefs.lang === 'nl' ? progression.rank.titleNl : progression.rank.titleEn}
                  </span>
                </button>
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">·</span>
                <button
                  type="button"
                  data-testid="global-stats-btn"
                  onClick={() => openStatsTab('overview')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[#003082] transition-colors hover:underline whitespace-nowrap dark:text-[#93C5FD]"
                >
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.stats}</span>
                </button>
              </div>
            </div>

            {/* Clear Entry-Point Hero: Dominant Mini Daily 5 + 2 Quiet Secondary Choices */}
            <section
              aria-labelledby="daily-challenges-heading"
              data-testid="daily-challenges-section"
              className="mb-4"
            >
              <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
                {/* Dominant Focal Anchor (8 cols): 5 Minutes — Mini Daily 5 */}
                <div
                  data-testid="mini-daily-card"
                  className={`atlas-graticule-surface flex flex-col justify-between rounded-2xl border p-5 sm:p-6 transition-colors lg:col-span-8 ${
                    miniDone
                      ? prefs.colorblind
                        ? 'border-[#0072B2]/45 bg-[#EFF6FF] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]/70'
                        : 'border-[#0D9488]/45 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/70'
                      : 'border-[#C8D4E3] bg-white shadow-[0_1px_2px_rgba(15,27,45,0.04)] dark:border-[#243247] dark:bg-[#111B2E]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="font-semibold text-[#003082] dark:text-[#93C5FD]">
                        {prefs.lang === 'nl'
                          ? `5 minuten · ${today}`
                          : `5 minutes · ${today}`}
                      </p>
                      <span className="font-mono font-semibold text-[#526075] tabular-nums dark:text-[#94A3B8]">
                        {miniCompletedCount}/{todayMiniDailyGames.length} ·{' '}
                        {miniEarnedScore.toLocaleString('nl-NL')} / {miniTotalMaxScore.toLocaleString('nl-NL')} {ptsUnit}
                      </span>
                    </div>

                    <h1
                      id="daily-challenges-heading"
                      className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F1B2D] sm:text-3xl dark:text-white"
                    >
                      Mini Daily 5
                    </h1>
                    <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
                      {prefs.lang === 'nl'
                        ? 'Vijf wisselende aardrijkskunde- en treinpuzzels — elke dag voor iedereen gelijk.'
                        : 'Five rotating geography and rail puzzles — identical worldwide every day.'}
                    </p>

                    {/* Today's 5 Rotating Games — Touch-Safe Inline Strip */}
                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
                      {todayMiniDailyGames.map((game, idx) => {
                        const progress = todayMap[game.id];
                        const isDone = progress?.status === 'completed';
                        const chipScore =
                          isDone && progress
                            ? normalizeDailyScore(progress.score, progress.maxScore || game.maxScore)
                            : 0;
                        return (
                          <button
                            key={game.id}
                            type="button"
                            onClick={() =>
                              isDone ? setReviewCompletedGameId(game.id) : launchDailyGame(game.id)
                            }
                            title={getGameName(game, prefs.lang)}
                            className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors sm:flex-col sm:items-start sm:justify-start sm:gap-1.5 sm:px-2.5 ${
                              isDone
                                ? doneSurfaceClass
                                : 'border-[#E2E7EE] bg-[#F8FAFC] hover:border-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:hover:border-[#60A5FA]'
                            }`}
                          >
                            <span className="flex items-center gap-2 sm:w-full sm:justify-between">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold tabular-nums ${
                                  isDone
                                    ? doneBadgeClass
                                    : 'bg-[#E8EEF5] text-[#003082] dark:bg-[#1E293B] dark:text-[#93C5FD]'
                                }`}
                              >
                                {isDone ? (
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span className="truncate font-semibold text-[#0F1B2D] sm:hidden dark:text-[#F1F5F9]">
                                {getGameName(game, prefs.lang)}
                              </span>
                              {isDone && progress && (
                                <span
                                  className={`hidden font-mono text-[10px] font-bold tabular-nums sm:inline ${doneTextClass}`}
                                >
                                  {chipScore.toLocaleString('nl-NL')}
                                </span>
                              )}
                            </span>
                            <span className="hidden w-full truncate font-semibold text-[#0F1B2D] sm:block dark:text-[#F1F5F9]">
                              {getGameName(game, prefs.lang)}
                            </span>
                            {isDone && progress && (
                              <span
                                className={`font-mono text-[11px] font-bold tabular-nums sm:hidden ${doneTextClass}`}
                              >
                                {chipScore.toLocaleString('nl-NL')} {ptsUnit}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Mini Daily Progress Bar */}
                    <div
                      className={`mt-4 h-1.5 w-full overflow-hidden rounded-full ${
                        miniDone ? doneBarTrackClass : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                        style={{ width: `${miniCompletionPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Single Primary Hero CTA */}
                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-testid="hero-mini-daily-cta"
                      onClick={startMiniDaily}
                      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap sm:h-11 sm:flex-initial dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <span>
                        {miniDone
                          ? prefs.lang === 'nl'
                            ? 'Bekijk Mini Daily 5 Uitslag'
                            : 'View Mini Daily 5 Summary'
                          : miniCompletedCount > 0
                            ? prefs.lang === 'nl'
                              ? `Ga verder (nog ${todayMiniDailyGames.length - miniCompletedCount})`
                              : `Continue Mini Daily (${todayMiniDailyGames.length - miniCompletedCount} left)`
                            : 'Start Mini Daily 5'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {miniDone && (
                      <button
                        type="button"
                        data-testid="hero-daily5-challenge-btn"
                        onClick={() => openMiniDailyChallengeModal(today, false)}
                        className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#003082] bg-[#EEF3FA] px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#DCE7F7] whitespace-nowrap sm:h-11 dark:border-[#60A5FA]/60 dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD]"
                      >
                        <Swords className="h-4 w-4" aria-hidden="true" />
                        <span>{prefs.lang === 'nl' ? 'Daag vriend uit' : 'Challenge Friend'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 2 Compact Quiet Secondary Choices (4 cols desktop / 2-col row tablet) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
                  {/* Choice 2: Pick 1 Game */}
                  <button
                    type="button"
                    data-testid="choose-one-game-card"
                    onClick={focusGamePicker}
                    className="group flex min-h-[112px] flex-col justify-between rounded-2xl border border-[#DCE3EC] bg-white/90 p-4 text-left transition-colors hover:border-[#003082] hover:bg-white dark:border-[#243247] dark:bg-[#111B2E]/90 dark:hover:border-[#60A5FA] dark:hover:bg-[#111B2E]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#526075] dark:text-[#94A3B8]">
                          {prefs.lang === 'nl'
                            ? `1 spel · ${GAMES_CATALOG.length - completedTodayCount} van ${GAMES_CATALOG.length} open`
                            : `1 game · ${GAMES_CATALOG.length - completedTodayCount} of ${GAMES_CATALOG.length} open`}
                        </span>
                        <Search
                          className="h-4 w-4 shrink-0 text-[#64748B] transition-colors group-hover:text-[#003082] dark:text-[#94A3B8] dark:group-hover:text-[#93C5FD]"
                          aria-hidden="true"
                        />
                      </div>
                      <h2 className="mt-1.5 font-display text-base font-bold tracking-tight text-[#0F1B2D] group-hover:text-[#003082] dark:text-white dark:group-hover:text-[#93C5FD]">
                        {prefs.lang === 'nl' ? '1 spel uitkiezen' : 'Pick 1 Game'}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                        {prefs.lang === 'nl'
                          ? 'Spring direct naar het overzicht en zoek of filter op categorie.'
                          : 'Jump straight to all 20 games and search or filter by category.'}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#003082] whitespace-nowrap dark:text-[#93C5FD]">
                      <span>{prefs.lang === 'nl' ? 'Zoek een spel' : 'Browse & search'}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>

                  {/* Choice 3: Play All (Full Gauntlet) */}
                  <button
                    type="button"
                    data-testid="full-gauntlet-card"
                    title={`${fullEarnedScore.toLocaleString('nl-NL')} / ${fullTotalMaxScore.toLocaleString('nl-NL')} ${ptsUnit}`}
                    onClick={
                      completedTodayCount === GAMES_CATALOG.length
                        ? () => {
                            setGauntletDate(today);
                            setSummaryModalMode('full');
                          }
                        : startDailyGauntlet
                    }
                    className={`group flex min-h-[112px] flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                      completedTodayCount === GAMES_CATALOG.length
                        ? doneSurfaceClass
                        : 'border-[#DCE3EC] bg-white/90 hover:border-[#003082] hover:bg-white dark:border-[#243247] dark:bg-[#111B2E]/90 dark:hover:border-[#60A5FA] dark:hover:bg-[#111B2E]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#526075] tabular-nums dark:text-[#94A3B8]">
                          ~20 min · {completedTodayCount}/{GAMES_CATALOG.length}
                        </span>
                        <Trophy
                          className="h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FFC917]"
                          aria-hidden="true"
                        />
                      </div>
                      <h2 className="mt-1.5 font-display text-base font-bold tracking-tight text-[#0F1B2D] group-hover:text-[#003082] dark:text-white dark:group-hover:text-[#93C5FD]">
                        {prefs.lang === 'nl' ? 'Alles (Dagmarathon)' : 'Play All (Gauntlet)'}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                        {completedTodayCount === GAMES_CATALOG.length
                          ? `${fullEarnedScore.toLocaleString('nl-NL')} / ${fullTotalMaxScore.toLocaleString('nl-NL')} ${ptsUnit}`
                          : prefs.lang === 'nl'
                            ? 'Speel alle 20 dagelijkse puzzels achter elkaar voor de maximale dagscore.'
                            : 'Play all 20 daily puzzles back-to-back for the full daily score.'}
                      </p>
                      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                          style={{ width: `${dailyCompletionPct}%` }}
                        />
                      </div>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#003082] whitespace-nowrap dark:text-[#93C5FD]">
                      <span>
                        {completedTodayCount === GAMES_CATALOG.length
                          ? prefs.lang === 'nl'
                            ? 'Bekijk Dagmarathon-uitslag'
                            : 'View Gauntlet summary'
                          : completedTodayCount > 0
                            ? prefs.lang === 'nl'
                              ? `Ga verder (${GAMES_CATALOG.length - completedTodayCount} over)`
                              : `Continue (${GAMES_CATALOG.length - completedTodayCount} left)`
                            : prefs.lang === 'nl'
                              ? 'Start volledige Dagmarathon'
                              : 'Start full Gauntlet'}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </div>
              </div>
            </section>

            {/* Compact Lower Strip: Quick Favorites + 197 Flags Quiz + World Passport */}
            <section
              aria-label={prefs.lang === 'nl' ? 'Snelle favorieten en Wereldpaspoort' : 'Quick shortcuts and World Passport'}
              data-testid="quick-shortcuts-strip"
              className="mb-9"
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {topQuickGames.map((gid) => {
                  const game = GAMES_CATALOG.find((g) => g.id === gid)!;
                  const Icon = GAME_ICONS[gid];
                  const prog = todayMap[gid];
                  const isDone = prog?.status === 'completed';
                  const normProg =
                    isDone && prog
                      ? normalizeStoredGameScore(gid, prog.score, prog.maxScore || game.maxScore)
                      : null;
                  const compactMeta =
                    gid === 'spoordle'
                      ? isDone && normProg
                        ? `#${todaySpoordleDayNum} · ${normProg.score.toLocaleString('nl-NL')} ${ptsUnit}`
                        : `${prefs.lang === 'nl' ? 'Dag' : 'Day'} #${todaySpoordleDayNum}`
                      : isDone && normProg
                        ? `${normProg.score.toLocaleString('nl-NL')} / ${normProg.maxScore.toLocaleString('nl-NL')}`
                        : prefs.lang === 'nl'
                          ? 'Favoriet'
                          : 'Favorite';

                  return (
                    <button
                      key={gid}
                      type="button"
                      data-testid={gid === 'spoordle' ? 'spoordle-focus-card' : `top-game-${gid}`}
                      onClick={() =>
                        isDone && gid !== 'spoordle'
                          ? setReviewCompletedGameId(gid)
                          : launchDailyGame(gid)
                      }
                      className="group flex min-h-[52px] items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white/80 px-3 py-2 text-left transition-colors hover:border-[#003082] hover:bg-white dark:border-[#1E293B] dark:bg-[#111B2E]/75 dark:hover:border-[#60A5FA] dark:hover:bg-[#111B2E]"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          isDone ? doneIconClass : getCategoryIconClasses(game.category)
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-xs font-bold text-[#0F1B2D] group-hover:text-[#003082] dark:text-[#F1F5F9] dark:group-hover:text-[#93C5FD]">
                          {getGameName(game, prefs.lang)}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                          {compactMeta}
                        </span>
                      </span>
                    </button>
                  );
                })}

                {/* All 197 Flags Quiz Shortcut */}
                <button
                  type="button"
                  data-testid="quick-flags-quiz-btn"
                  onClick={() => {
                    setShowPassport(false);
                    setActiveSession(null);
                    setActiveTypingQuiz({ mode: 'flags', scope: 'World', challenge: null });
                  }}
                  className="group flex min-h-[52px] items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white/80 px-3 py-2 text-left transition-colors hover:border-[#003082] hover:bg-white dark:border-[#1E293B] dark:bg-[#111B2E]/75 dark:hover:border-[#60A5FA] dark:hover:bg-[#111B2E]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FA] text-[#003082] dark:bg-[#1E293B] dark:text-[#FFC917]">
                    <Flag className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xs font-bold text-[#0F1B2D] group-hover:text-[#003082] dark:text-[#F1F5F9] dark:group-hover:text-[#93C5FD]">
                      {prefs.lang === 'nl' ? '197 Vlaggen Quiz' : '197 Flags Quiz'}
                    </span>
                    <span className="block truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {prefs.lang === 'nl' ? 'Vrij oefenen' : 'Open practice'}
                    </span>
                  </span>
                </button>

                {/* World Passport Compact Shortcut */}
                <button
                  type="button"
                  data-testid="atlas-passport-card"
                  onClick={() => {
                    setActiveSession(null);
                    setActiveTypingQuiz(null);
                    setShowPassport(true);
                  }}
                  className="group col-span-2 flex min-h-[52px] items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white/80 px-3 py-2 text-left transition-colors hover:border-[#0D9488] hover:bg-white sm:col-span-2 lg:col-span-1 dark:border-[#1E293B] dark:bg-[#111B2E]/75 dark:hover:border-[#14B8A6] dark:hover:bg-[#111B2E]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#0D9488] dark:bg-[#0D2A29] dark:text-[#5EEAD4]">
                    <Globe2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-display text-xs font-bold text-[#0F1B2D] group-hover:text-[#003082] dark:text-[#F1F5F9] dark:group-hover:text-[#93C5FD]">
                        {prefs.lang === 'nl' ? 'Wereldpaspoort' : 'World Passport'}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                        {passportSummary.discoveredCount}/{passportSummary.totalCountries}
                      </span>
                    </span>
                    <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                      <span
                        className={`block h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                        style={{ width: `${passportSummary.discoveredPct}%` }}
                      />
                    </span>
                  </span>
                </button>
              </div>
            </section>

            {/* All 20 Geography & Rail Games Grid */}
            <section
              ref={gamesSectionRef}
              aria-labelledby="global-games-heading"
              className="scroll-mt-20"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2
                    id="global-games-heading"
                    className="font-display text-xl font-bold tracking-tight text-[#0F1B2D] sm:text-2xl dark:text-white"
                  >
                    {t.globalSuite}
                  </h2>
                  <span className="font-mono text-xs font-medium text-[#526075] tabular-nums dark:text-[#94A3B8]">
                    {completedTodayCount}/{GAMES_CATALOG.length}{' '}
                    {prefs.lang === 'nl' ? 'voltooid' : 'done'} ({dailyCompletionPct}%)
                  </span>
                </div>

                {/* Live Search + Unplayed Filter + Surprise Me Controls */}
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <div className="relative min-w-[160px] flex-1 sm:w-52 sm:flex-none">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                      aria-hidden="true"
                    />
                    <input
                      ref={hubSearchInputRef}
                      id="hub-game-search"
                      type="search"
                      value={hubSearch}
                      onChange={(e) => setHubSearch(e.target.value)}
                      data-testid="hub-game-search"
                      placeholder={
                        prefs.lang === 'nl' ? 'Zoek een spel…' : 'Search a game…'
                      }
                      aria-label={prefs.lang === 'nl' ? 'Zoek spellen' : 'Search games'}
                      className={`h-11 w-full rounded-lg border bg-white pl-9 pr-8 text-base text-[#0F1B2D] placeholder:text-[#94A3B8] transition-all focus:border-[#003082] focus:outline-none sm:h-9 sm:text-xs dark:bg-[#111B2E] dark:text-white dark:focus:border-[#60A5FA] ${
                        searchHighlighted
                          ? 'border-[#003082] ring-2 ring-[#003082]/25 dark:border-[#FFC917] dark:ring-[#FFC917]/30'
                          : 'border-[#D4DCE6] dark:border-[#243247]'
                      }`}
                    />
                    {hubSearch && (
                      <button
                        type="button"
                        aria-label={prefs.lang === 'nl' ? 'Wis zoekterm' : 'Clear search'}
                        onClick={() => setHubSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {completedGlobalGames.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={hubUnplayedOnly}
                      data-testid="hub-unplayed-toggle"
                      onClick={() => setHubUnplayedOnly((v) => !v)}
                      className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap sm:h-9 ${
                        hubUnplayedOnly
                          ? 'border-[#003082] bg-[#EEF3FA] text-[#003082] dark:border-[#60A5FA] dark:bg-[#1E3A5F] dark:text-[#93C5FD]'
                          : 'border-[#D4DCE6] bg-white text-[#526075] hover:border-[#003082] hover:text-[#003082] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]'
                      }`}
                    >
                      <span>
                        {prefs.lang === 'nl' ? 'Alleen ongespeeld' : 'Unplayed only'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="hub-surprise-btn"
                    onClick={launchSurpriseDaily}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap sm:h-9 dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#FFC917] dark:hover:border-[#FFC917] dark:hover:bg-[#162238]"
                  >
                    <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{prefs.lang === 'nl' ? 'Verras me' : 'Surprise me'}</span>
                  </button>
                </div>
              </div>

              {/* Single-Row Horizontally Scrollable Category Filter Tabs */}
              <div
                data-testid="hub-category-filters"
                className="no-scrollbar -mx-4 mb-5 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0"
                role="tablist"
                aria-label={prefs.lang === 'nl' ? 'Filter op categorie' : 'Filter by category'}
              >
                {GAME_CATEGORIES.map((cat) => {
                  const active = hubCategory === cat.id;
                  const count =
                    cat.id === 'all'
                      ? GAMES_CATALOG.length
                      : GAMES_CATALOG.filter((g) => g.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHubCategory(cat.id)}
                      className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap sm:min-h-[36px] sm:px-3 ${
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

              {/* Empty Search State */}
              {filteredSuitePool.length === 0 ? (
                <div className="rounded-2xl border border-[#D4DCE6] bg-white p-8 text-center dark:border-[#243247] dark:bg-[#111B2E]">
                  <p className="font-display text-base font-bold text-[#0F1B2D] dark:text-white">
                    {prefs.lang === 'nl'
                      ? `Geen spellen gevonden voor "${hubSearch}"`
                      : `No games found for "${hubSearch}"`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHubSearch('');
                      setHubCategory('all');
                    }}
                    className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  >
                    {prefs.lang === 'nl' ? 'Toon alle 20 spellen' : 'Show all 20 games'}
                  </button>
                </div>
              ) : unplayedGlobalGames.length > 0 ? (
                <div
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  data-testid="unplayed-games-grid"
                >
                  {unplayedGlobalGames.map((game) => {
                    const Icon = GAME_ICONS[game.id];
                    const best = bestScoreByGame[game.id];
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => launchDailyGame(game.id)}
                        className="group flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 text-left transition-all hover:border-[#003082] hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:border-[#243247] dark:bg-[#111B2E] dark:hover:border-[#60A5FA]"
                      >
                        <div>
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${getCategoryIconClasses(game.category)}`}
                            >
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <span className="font-mono text-[11px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                              {getGameFormat(game, prefs.lang)}
                              {game.supportsHardMode
                                ? prefs.lang === 'nl'
                                  ? ' · Moeilijk'
                                  : ' · Hard'
                                : ''}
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
                          <span className="inline-flex items-center gap-2">
                            <span>{t.playDaily}</span>
                            {typeof best === 'number' && (
                              <span className="font-mono text-[11px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                                · {prefs.lang === 'nl' ? 'Beste' : 'Best'}{' '}
                                {best.toLocaleString('nl-NL')} {ptsUnit}
                              </span>
                            )}
                          </span>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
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

              {/* Completed Today Section (Automatically Moved to Bottom; Hidden when Unplayed-Only is active) */}
              {completedGlobalGames.length > 0 && !hubUnplayedOnly && (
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
                      const normalized = normalizeStoredGameScore(
                        game.id,
                        progress.score,
                        progress.maxScore || game.maxScore
                      );
                      const maxPts = normalized.maxScore;
                      const pct =
                        maxPts > 0
                          ? Math.min(100, Math.round((normalized.score / maxPts) * 100))
                          : 100;

                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => {
                            setCopiedReview(false);
                            setReviewCompletedGameId(game.id);
                          }}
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
                              <span className={`font-mono text-xs font-semibold tabular-nums ${doneTextClass}`}>
                                ✓ {t.completed}
                                {progress.hardMode
                                  ? prefs.lang === 'nl'
                                    ? ' · Moeilijk'
                                    : ' · Hard'
                                  : ''}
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
                                  {normalized.score.toLocaleString('nl-NL')} / {maxPts.toLocaleString('nl-NL')} {ptsUnit}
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

      {/* Clean Site Footer on top-level views (hidden during active gameplay) */}
      {!activeSession && !activeTypingQuiz && (
        <SiteFooter
          lang={prefs.lang}
          onNavigateSection={(sec) => {
            setActiveSession(null);
            setActiveTypingQuiz(null);
            setShowPassport(false);
            setGauntletQueue(null);
            setSection(sec);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenPassport={() => {
            setActiveSession(null);
            setActiveTypingQuiz(null);
            setGauntletQueue(null);
            setShowPassport(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLaunchSpoordle={() => launchDailyGame('spoordle')}
          onOpenStats={() => openStatsTab('overview')}
          onOpenShortcuts={() => setShowShortcutsModal(true)}
          onToggleLang={(next) => updatePrefs({ lang: next })}
        />
      )}

      {/* Global Statistics, Explorer Ranks, Streak Freeze & Progress Transfer Modal */}
      {showGlobalStats && (
        <Suspense fallback={null}>
          <GlobalStatsModal
            lang={prefs.lang}
            dailyProgress={dailyProgress}
            today={today}
            initialTab={statsInitialTab}
            onClose={() => setShowGlobalStats(false)}
            onOpenPassport={() => {
              setShowGlobalStats(false);
              setActiveSession(null);
              setActiveTypingQuiz(null);
              setShowPassport(true);
            }}
            onImported={(data) => {
              setDailyProgress(data.dailyProgress ?? loadDailyProgress());
              setPrefs(data.prefs ?? loadPrefs());
              setProfile(data.profile ?? loadProfile());
              setPassportSummary(getPassportQuickSummary());
              setProgressionVersion((v) => v + 1);
            }}
          />
        </Suspense>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {showShortcutsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={prefs.lang === 'nl' ? 'Sneltoetsen' : 'Keyboard Shortcuts'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4 backdrop-blur-xs"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243247] dark:bg-[#111B2E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="h-5 w-5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                  {prefs.lang === 'nl' ? 'Sneltoetsen' : 'Keyboard Shortcuts'}
                </h2>
              </div>
              <button
                type="button"
                aria-label={prefs.lang === 'nl' ? 'Sluiten' : 'Close'}
                onClick={() => setShowShortcutsModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                {
                  key: 'Enter',
                  en: 'Confirm pin / submit guess / next round',
                  nl: 'Bevestig pin / verstuur gok / volgende ronde',
                },
                {
                  key: '1 – 4',
                  en: 'Select multiple-choice answers quickly',
                  nl: 'Kies direct meerkeuze-antwoorden',
                },
                {
                  key: 'H',
                  en: 'Reveal a hint (when available in Normal mode)',
                  nl: 'Toon een hint (indien beschikbaar in Normale modus)',
                },
                {
                  key: 'Esc',
                  en: 'Close open modals or return from dialogs',
                  nl: 'Sluit geopende vensters of dialogen',
                },
                {
                  key: '?',
                  en: 'Open or close this shortcuts guide',
                  nl: 'Open of sluit dit sneltoetsen-overzicht',
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0D1627]"
                >
                  <span className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                    {prefs.lang === 'nl' ? item.nl : item.en}
                  </span>
                  <kbd className="shrink-0 rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#003082] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#FFC917]">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Milestone / Rank-Up Celebration Toast */}
      {milestoneToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="milestone-toast"
          className="fixed bottom-20 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-[#F5B700]/60 bg-[#003082] px-4 py-3 text-white shadow-xl md:bottom-5 md:right-5 dark:border-[#FFC917]/60 dark:bg-[#111B2E]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFC917] text-[#0F1B2D]">
            {milestoneToast.kind === 'rank' ? (
              <Trophy className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Award className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wide text-[#FFC917] uppercase">
              {milestoneToast.title}
            </p>
            <p className="truncate font-display text-sm font-bold text-white">
              {milestoneToast.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMilestoneToast(null);
              openStatsTab('ranks');
            }}
            className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            {prefs.lang === 'nl' ? 'Bekijk' : 'View'}
          </button>
        </div>
      )}

      {/* Mini Daily 5 & Full Daily Gauntlet Combined Summary Modal */}
      {summaryModalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={summaryModalMode === 'mini' ? t.miniDailyComplete : t.gauntletComplete}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSummaryModalMode(null);
          }}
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

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {summaryModalMode === 'mini' && (
                <>
                  <button
                    type="button"
                    data-testid="summary-daily5-challenge-btn"
                    onClick={() => {
                      const d = summaryDate;
                      setSummaryModalMode(null);
                      openMiniDailyChallengeModal(d, false);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#003082] bg-[#EEF3FA] px-4 text-sm font-semibold text-[#003082] hover:bg-[#DCE7F7] whitespace-nowrap dark:border-[#60A5FA]/60 dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD]"
                  >
                    <Swords className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {prefs.lang === 'nl' ? 'Daag vriend uit (Daily 5)' : 'Challenge Friend (Daily 5)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = summaryDate;
                      setSummaryModalMode(null);
                      openMiniDailyChallengeModal(d, true);
                    }}
                    aria-label={prefs.lang === 'nl' ? 'Toon QR-code voor Daily 5' : 'Show Daily 5 QR code'}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9]"
                  >
                    <QrCode className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
                    <span>QR</span>
                  </button>
                </>
              )}
              {summaryModalMode === 'mini' &&
                summaryDate === today &&
                completedTodayCount < GAMES_CATALOG.length && (
                  <button
                    type="button"
                    onClick={startDailyGauntlet}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
                  >
                    <span>
                      {prefs.lang === 'nl'
                        ? `Doorgaan met Dagmarathon (nog ${GAMES_CATALOG.length - completedTodayCount})`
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
                  const total = games.reduce((s, g) => {
                    const rec = summaryDayMap[g.id];
                    if (rec?.status !== 'completed') return s;
                    return s + normalizeDailyScore(rec.score, rec.maxScore || g.maxScore);
                  }, 0);
                  const max = games.length * DAILY_GAME_MAX_SCORE;
                  const rows = games.slice(0, 8).map((g) => {
                    const rec = summaryDayMap[g.id];
                    const sc =
                      rec?.status === 'completed'
                        ? normalizeDailyScore(rec.score, rec.maxScore || g.maxScore)
                        : 0;
                    const icon =
                      sc >= DAILY_GAME_MAX_SCORE * 0.8
                        ? '🟩'
                        : sc >= DAILY_GAME_MAX_SCORE * 0.4
                          ? '🟨'
                          : '⬜';
                    return `${icon} ${getGameName(g, prefs.lang)}: ${sc.toLocaleString('nl-NL')}`;
                  });
                  void downloadOrShareScoreCardPng(
                    {
                      title: isMini ? t.miniDaily : t.dailyGauntlet,
                      subtitle: summaryDate,
                      badge: isMini
                        ? 'MINI DAILY 5'
                        : prefs.lang === 'nl'
                          ? 'DAGMARATHON'
                          : 'GAUNTLET',
                      score: total,
                      maxScore: max,
                      rows,
                      accentColor: '#FFC917',
                      footerUrl: isMini ? 'https://dailyglobe.nl/kleine-daily' : 'https://dailyglobe.nl',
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
              {canNativeShareText() && (
                <button
                  type="button"
                  onClick={async () => {
                    const baseText = summaryModalMode === 'mini' ? miniShareText : gauntletShareText;
                    const link =
                      summaryModalMode === 'mini'
                        ? 'https://dailyglobe.nl/kleine-daily'
                        : 'https://dailyglobe.nl';
                    await shareTextNatively({
                      title: summaryModalMode === 'mini' ? t.miniDaily : t.dailyGauntlet,
                      text: `${baseText}\n${link}`,
                    });
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{prefs.lang === 'nl' ? 'Deel' : 'Share'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  const baseText = summaryModalMode === 'mini' ? miniShareText : gauntletShareText;
                  const link =
                    summaryModalMode === 'mini'
                      ? 'https://dailyglobe.nl/kleine-daily'
                      : 'https://dailyglobe.nl';
                  const ok = await copyTextToClipboard(`${baseText}\n${link}`);
                  if (ok) {
                    setCopiedGauntlet(true);
                    setTimeout(() => setCopiedGauntlet(false), 2000);
                  }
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

      {/* Completed Daily Result Review Modal */}
      {reviewCompletedGameId && (() => {
        const reviewGame = GAMES_CATALOG.find((g) => g.id === reviewCompletedGameId);
        const reviewProgress = todayMap[reviewCompletedGameId];
        if (!reviewGame || !reviewProgress) return null;
        const normalizedReview = normalizeStoredGameScore(
          reviewGame.id,
          reviewProgress.score,
          reviewProgress.maxScore || reviewGame.maxScore
        );
        const displayScore = normalizedReview.score;
        const maxPts = normalizedReview.maxScore;
        const pct = maxPts > 0 ? Math.min(100, Math.round((displayScore / maxPts) * 100)) : 100;
        const emojiRows = reviewProgress.emojiRows?.length
          ? reviewProgress.emojiRows
          : [`${pct >= 80 ? '🟩' : pct >= 40 ? '🟨' : '⬜'} ${displayScore.toLocaleString('nl-NL')} / ${maxPts.toLocaleString('nl-NL')} ${ptsUnit}`];
        const gameUrl = getGameShareUrl(reviewGame.id);
        const shareBlock = [
          `dailyglobe.nl — ${getGameName(reviewGame, prefs.lang)} (${today})`,
          `Score: ${displayScore.toLocaleString('nl-NL')} / ${maxPts.toLocaleString('nl-NL')} (${pct}%)${reviewProgress.hardMode ? (prefs.lang === 'nl' ? ' · MOEILIJK' : ' · HARD MODE') : ''}`,
          ...emojiRows,
          gameUrl,
        ].join('\n');

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={getGameName(reviewGame, prefs.lang)}
            data-testid="completed-review-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4 backdrop-blur-xs"
            onClick={() => setReviewCompletedGameId(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl dark:border-[#243247] dark:bg-[#111B2E]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${doneBadgeClass}`}>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      {t.completed}
                    </span>
                    {reviewProgress.hardMode && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C] dark:bg-[#2A150E] dark:text-[#FDBA74]">
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        {prefs.lang === 'nl' ? 'Moeilijke modus' : 'Hard Mode'}
                      </span>
                    )}
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {today}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#0F1B2D] dark:text-white">
                    {getGameName(reviewGame, prefs.lang)}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label={prefs.lang === 'nl' ? 'Sluiten' : 'Close'}
                  onClick={() => setReviewCompletedGameId(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-baseline justify-between rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E293B] dark:bg-[#0D1627]">
                <div>
                  <span className="block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {prefs.lang === 'nl' ? 'Dagscore vandaag' : 'Today’s score'}
                  </span>
                  <span className="font-mono text-2xl font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {displayScore.toLocaleString('nl-NL')}
                  </span>
                  <span className="ml-1 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    / {maxPts.toLocaleString('nl-NL')} {ptsUnit}
                  </span>
                </div>
                <span className={`font-mono text-lg font-bold tabular-nums ${doneTextClass}`}>
                  {pct}%
                </span>
              </div>

              {emojiRows.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] px-4 py-3 font-mono text-xs leading-relaxed text-[#0F1B2D] dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#E2E8F0]">
                  {emojiRows.map((row, idx) => (
                    <div key={idx}>{row}</div>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(shareBlock);
                    if (ok) {
                      setCopiedReview(true);
                      setTimeout(() => setCopiedReview(false), 2000);
                    }
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white hover:bg-[#002366] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  {copiedReview ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedReview ? t.copied : t.shareResult}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const origin =
                      typeof window !== 'undefined' ? window.location.origin : 'https://dailyglobe.nl';
                    const url = buildStaticChallengeUrl(
                      {
                        v: 3,
                        seed: today,
                        gameSelection: reviewGame.id,
                        roundCount: 1,
                        region: isDutchGame(reviewGame.id) ? 'Netherlands' : 'World',
                        hardMode: reviewProgress.hardMode || undefined,
                        exactSeed: true,
                        hostName: profile.displayName,
                        hostColor: profile.avatarColor,
                        hostScore: displayScore,
                        hostMaxScore: maxPts,
                        hostRoundScores: [displayScore],
                      },
                      origin
                    );
                    const gameTitle = getGameName(reviewGame, prefs.lang);
                    const locale = prefs.lang === 'nl' ? 'nl-NL' : 'en-US';
                    const inviteMessage = buildChallengeInviteMessage({
                      title: gameTitle,
                      shareUrl: url,
                      lang: prefs.lang,
                      score: displayScore,
                      maxScore: maxPts,
                      hardMode: Boolean(reviewProgress.hardMode),
                    });
                    setReviewCompletedGameId(null);
                    setHubChallengeModalPayload({
                      title: gameTitle,
                      subtitle: `${prefs.lang === 'nl' ? 'Dagelijks' : 'Daily'} · ${today}`,
                      shareUrl: url,
                      inviteMessage,
                      lang: prefs.lang,
                      hardMode: Boolean(reviewProgress.hardMode),
                      scoreLabel: `${profile.displayName}: ${displayScore.toLocaleString(locale)} / ${maxPts.toLocaleString(locale)} ${ptsUnit}`,
                    });
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#003082] bg-[#EEF3FA] px-3.5 text-xs font-semibold text-[#003082] hover:bg-[#DCE7F7] whitespace-nowrap dark:border-[#60A5FA]/60 dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD]"
                >
                  <Swords className="h-4 w-4" />
                  <span>{prefs.lang === 'nl' ? 'Daag uit & QR' : 'Challenge & QR'}</span>
                </button>
                {canNativeShareText() && (
                  <button
                    type="button"
                    onClick={async () => {
                      await shareTextNatively({
                        title: `${getGameName(reviewGame, prefs.lang)} · dailyglobe.nl`,
                        text: shareBlock,
                      });
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>{prefs.lang === 'nl' ? 'Deel' : 'Share'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    void downloadOrShareScoreCardPng(
                      {
                        title: getGameName(reviewGame, prefs.lang),
                        subtitle: today,
                        badge: reviewProgress.hardMode ? 'HARD MODE' : pct === 100 ? 'PERFECT 100%' : 'DAILY',
                        score: displayScore,
                        maxScore: maxPts,
                        rows: emojiRows,
                        playerName: profile.displayName,
                        streak,
                        accentColor: reviewProgress.hardMode
                          ? '#F97316'
                          : reviewGame.category === 'rail'
                            ? '#FFC917'
                            : '#0D9488',
                        footerUrl: gameUrl,
                        lang: prefs.lang,
                      },
                      `dailyglobe-${reviewGame.id}-${today}.png`
                    );
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                >
                  <Download className="h-4 w-4" />
                  <span>PNG</span>
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#EDF1F6] pt-3 dark:border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => {
                    const id = reviewGame.id;
                    setReviewCompletedGameId(null);
                    launchPracticeGame(id, isDutchGame(id) ? 'Netherlands' : 'World');
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{prefs.lang === 'nl' ? 'Oefenronde spelen' : 'Play Practice Seed'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = reviewGame.id;
                    setReviewCompletedGameId(null);
                    launchDailyGame(id);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#526075] hover:bg-[#F1F4F8] hover:text-[#0F1B2D] whitespace-nowrap dark:border-[#334155] dark:bg-[#151F32] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-white"
                >
                  <span>{prefs.lang === 'nl' ? 'Open dagpuzzel' : 'Open Daily'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (< md, hidden during active gameplay) */}
      {showMobileBottomNav && (
        <nav
          aria-label="Mobile navigation"
          data-testid="mobile-bottom-nav"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE3EC] bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-[#1E293B] dark:bg-[#0F172A]/95"
        >
          <div className="grid h-14 grid-cols-4 items-center">
            {(
              [
                { id: 'hub', label: t.navHub, icon: Home },
                { id: 'practice', label: t.navPractice, icon: Dumbbell },
                { id: 'archive', label: t.navArchive, icon: CalendarDays },
                { id: 'friends', label: t.navFriends, icon: Users },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSession(null);
                    setActiveTypingQuiz(null);
                    setShowPassport(false);
                    setGauntletQueue(null);
                    setSection(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? 'text-[#003082] dark:text-[#FFC917]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-8 rounded-full bg-[#003082] dark:bg-[#FFC917]"
                    />
                  )}
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[10px] font-semibold tracking-tight leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Global Hub Challenge & Daily 5 QR Modal */}
      <ChallengeShareModal
        payload={hubChallengeModalPayload}
        onClose={() => setHubChallengeModalPayload(null)}
      />

      {/* Offline status toast indicator */}
      <OfflineIndicator lang={prefs.lang} />
    </div>
  );
}
