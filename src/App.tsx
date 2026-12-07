import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Flame,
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
  X,
} from 'lucide-react';
import { GAMES_CATALOG, GameId, UI_TEXT, getGameName } from './data/i18n';
import {
  RegionFilter,
  buildGauntletShareCard,
  generateSpoordleRounds,
} from './engine/gameLogic';
import { getTodayDateString } from './engine/geoMath';
import {
  DailyProgressMap,
  PlayerProfile,
  UserPrefs,
  computeDailyStreak,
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
import { RouteMap } from './components/games/spoordle/RouteMap';
import { SpoordleGame } from './components/games/SpoordleGame';
import { SilhouetteGame } from './components/games/SilhouetteGame';
import { HeatMapGame } from './components/games/HeatMapGame';
import { BorderRouteGame } from './components/games/BorderRouteGame';
import { FlagRevealGame } from './components/games/FlagRevealGame';
import { MapPinpointerGame } from './components/games/MapPinpointerGame';
import { GeoGridGame } from './components/games/GeoGridGame';
import { CapitalDeductionGame } from './components/games/CapitalDeductionGame';
import { HigherLowerGame } from './components/games/HigherLowerGame';
import { NeighborRushGame } from './components/games/NeighborRushGame';
import { DistanceDuelGame } from './components/games/DistanceDuelGame';
import { CapitalSprintGame } from './components/games/CapitalSprintGame';
import { StationPinpointerGame } from './components/games/StationPinpointerGame';
import { CoordDuelGame } from './components/games/CoordDuelGame';
import { ClimateDetectiveGame } from './components/games/ClimateDetectiveGame';
import { PhysicalAtlasGame } from './components/games/PhysicalAtlasGame';
import { AntipodeGame } from './components/games/AntipodeGame';
import { ArchiveView } from './components/ArchiveView';
import { PracticeView } from './components/PracticeView';
import { MultiplayerHub } from './components/MultiplayerHub';

type TopSection = 'hub' | 'practice' | 'archive' | 'friends';

interface ActiveGameSession {
  gameId: GameId;
  mode: 'daily' | 'archive' | 'practice' | 'gauntlet';
  seed: string;
  dateKey?: string;
  region: RegionFilter;
  modeLabel: string;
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
};

function isDutchRailGame(gameId: GameId): boolean {
  return gameId === 'spoordle' || gameId === 'stationpinpointer';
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

export default function App() {
  const [section, setSection] = useState<TopSection>('hub');
  const [prefs, setPrefs] = useState<UserPrefs>(() => loadPrefs());
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [dailyProgress, setDailyProgress] = useState<DailyProgressMap>(() => loadDailyProgress());
  const [activeSession, setActiveSession] = useState<ActiveGameSession | null>(null);
  const [gauntletQueue, setGauntletQueue] = useState<GameId[] | null>(null);
  const [gauntletIndex, setGauntletIndex] = useState(0);
  const [showGauntletSummary, setShowGauntletSummary] = useState(false);
  const [copiedGauntlet, setCopiedGauntlet] = useState(false);
  const [countdown, setCountdown] = useState(() => getTimeToMidnight());
  const [cachedDaysCount, setCachedDaysCount] = useState(8);
  const [initialJoinCode, setInitialJoinCode] = useState<string | null>(null);

  const today = getTodayDateString();
  const t = UI_TEXT[prefs.lang];

  // Prefetch today + next 7 days into offline localStorage cache & parse ?join= deep links
  useEffect(() => {
    getCachedDailyBundle(today);
    prefetchNext7DaysOffline(today).then((n) => setCachedDaysCount(n));

    const params = new URLSearchParams(window.location.search);
    const join = params.get('join');
    if (join && join.trim().length === 6) {
      setInitialJoinCode(join.toUpperCase().trim());
      setSection('friends');
    }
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
  const streak = useMemo(() => computeDailyStreak(dailyProgress, today), [dailyProgress, today]);

  // Today's Spoor-dle first route preview for the featured spotlight map
  const todaySpoordlePreview = useMemo(() => generateSpoordleRounds(today, 5)[0], [today]);

  const launchDailyGame = (gameId: GameId) => {
    setGauntletQueue(null);
    setActiveSession({
      gameId,
      mode: 'daily',
      seed: today,
      dateKey: today,
      region: isDutchRailGame(gameId) ? 'Netherlands' : 'World',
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
      region: isDutchRailGame(gameId) ? 'Netherlands' : 'World',
      modeLabel: `${prefs.lang === 'nl' ? 'Archief' : 'Archive'} · ${dateStr}`,
    });
  };

  const launchPracticeGame = (gameId: GameId, region: RegionFilter) => {
    setGauntletQueue(null);
    const randomSeed = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setActiveSession({
      gameId,
      mode: 'practice',
      seed: randomSeed,
      region,
      modeLabel: `${prefs.lang === 'nl' ? 'Oefenen' : 'Practice'} · ${region}`,
    });
  };

  const startDailyGauntlet = () => {
    const unplayed = GAMES_CATALOG.filter((g) => todayMap[g.id]?.status !== 'completed').map(
      (g) => g.id
    );
    const queue = unplayed.length > 0 ? unplayed : GAMES_CATALOG.map((g) => g.id);
    setGauntletQueue(queue);
    setGauntletIndex(0);
    setShowGauntletSummary(false);
    const first = queue[0];
    setActiveSession({
      gameId: first,
      mode: 'gauntlet',
      seed: today,
      dateKey: today,
      region: isDutchRailGame(first) ? 'Netherlands' : 'World',
      modeLabel: `${t.dailyGauntlet} · ${today}`,
    });
  };

  const advanceGauntlet = () => {
    if (!gauntletQueue) return;
    const nextIdx = gauntletIndex + 1;
    if (nextIdx >= gauntletQueue.length) {
      setActiveSession(null);
      setShowGauntletSummary(true);
      setSection('hub');
      return;
    }
    setGauntletIndex(nextIdx);
    const nextGame = gauntletQueue[nextIdx];
    setActiveSession({
      gameId: nextGame,
      mode: 'gauntlet',
      seed: today,
      dateKey: today,
      region: isDutchRailGame(nextGame) ? 'Netherlands' : 'World',
      modeLabel: `${t.dailyGauntlet} · ${today}`,
    });
  };

  const handleGameComplete = (score: number, maxScore: number, emojiRows: string[]) => {
    if (!activeSession) return;
    if (activeSession.dateKey) {
      const updated = saveDailyResult({
        gameId: activeSession.gameId,
        date: activeSession.dateKey,
        status: 'completed',
        score,
        maxScore,
        emojiRows,
        completedAt: Date.now(),
      });
      setDailyProgress(updated);

      // Automatically sync completed today scores to any saved private daily leagues
      if (activeSession.dateKey === today) {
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
              scores: { [activeSession.gameId]: score },
            }),
          }).catch(() => {});
        });
      }
    }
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

  const gauntletShareText = useMemo(() => {
    const items = GAMES_CATALOG.map((g) => ({
      gameId: g.id,
      name: getGameName(g, prefs.lang),
      score: todayMap[g.id]?.score ?? 0,
      maxScore: todayMap[g.id]?.maxScore ?? g.maxScore,
    }));
    return buildGauntletShareCard(today, items);
  }, [todayMap, today, prefs.lang]);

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
        ? { current: gauntletIndex + 1, total: gauntletQueue.length }
        : null,
      statsSummary: getStatsForGame(activeSession.gameId),
    };

    switch (activeSession.gameId) {
      case 'spoordle':
        return (
          <SpoordleGame
            key={sessionKey}
            {...commonProps}
            isPracticeMode={activeSession.mode === 'practice'}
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
    }
  };

  const featuredMeta = GAMES_CATALOG[0];
  const globalGames = GAMES_CATALOG.slice(1);
  const unplayedGlobalGames = globalGames.filter((g) => todayMap[g.id]?.status !== 'completed');
  const completedGlobalGames = globalGames.filter((g) => todayMap[g.id]?.status === 'completed');
  const spoordleToday = todayMap['spoordle'];
  const spoordleDone = spoordleToday?.status === 'completed';
  const spoordlePct =
    spoordleDone && spoordleToday.maxScore > 0
      ? Math.min(100, Math.round((spoordleToday.score / spoordleToday.maxScore) * 100))
      : 0;
  const dailyCompletionPct = Math.round((completedTodayCount / GAMES_CATALOG.length) * 100);
  const doneSurfaceClass = prefs.colorblind
    ? 'border-[#0072B2]/45 bg-[#EFF6FF] hover:border-[#0072B2]'
    : 'border-[#0D9488]/45 bg-[#F2FBF7] hover:border-[#0D9488]';
  const doneBadgeClass = prefs.colorblind
    ? 'bg-[#0072B2] text-white'
    : 'bg-[#0D9488] text-white';
  const doneIconClass = prefs.colorblind
    ? 'bg-[#DBEAFE] text-[#0072B2] group-hover:bg-[#0072B2] group-hover:text-white'
    : 'bg-[#D1FAE5] text-[#047857] group-hover:bg-[#0D9488] group-hover:text-white';
  const doneBarTrackClass = prefs.colorblind ? 'bg-[#BFDBFE]' : 'bg-[#D1FAE5]';
  const doneBarFillClass = prefs.colorblind ? 'bg-[#0072B2]' : 'bg-[#0D9488]';
  const doneTextClass = prefs.colorblind ? 'text-[#0072B2]' : 'text-[#047857]';

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F1B2D]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#DCE3EC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveSession(null);
              setGauntletQueue(null);
              setSection('hub');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#003082] whitespace-nowrap shrink-0"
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
              const active = !activeSession && section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSession(null);
                    setGauntletQueue(null);
                    setSection(item.id);
                  }}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#003082] underline decoration-[#F5B700] decoration-2 underline-offset-8'
                      : 'text-[#526075] hover:text-[#0F1B2D]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA Button */}
          <button
            type="button"
            onClick={startDailyGauntlet}
            className="h-10 rounded-lg bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002366] whitespace-nowrap shrink-0"
          >
            {t.dailyGauntlet}
          </button>
        </div>

        {/* Mobile Bottom-of-Header Compact Nav Row (<= 15% viewport height) */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center justify-around border-t border-[#EDF1F6] bg-white px-2 py-2 md:hidden"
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
                setGauntletQueue(null);
                setSection(item.id);
              }}
              className={`px-2 py-1 text-xs font-semibold whitespace-nowrap ${
                !activeSession && section === item.id ? 'text-[#003082]' : 'text-[#526075]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main View Switcher */}
      <main>
        {activeSession ? (
          renderActiveGame()
        ) : section === 'practice' ? (
          <PracticeView lang={prefs.lang} onLaunchPractice={launchPracticeGame} />
        ) : section === 'archive' ? (
          <ArchiveView
            lang={prefs.lang}
            dailyProgress={dailyProgress}
            onPlayArchive={launchArchiveGame}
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
          />
        ) : (
          /* DAILY HUB DASHBOARD */
          <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
            {/* Workspace Utility Toolbar (EN/NL, Colorblind, Sound, Offline Cache Info) */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7EE] pb-4 text-xs text-[#526075]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {t.nextResetIn}{' '}
                  <strong className="font-mono text-[#0F1B2D] tabular-nums">{countdown}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0F1B2D]">
                  <Flame className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{streak}</span> {t.streakDays}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-[#003082] tabular-nums">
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
                {/* EN / NL Language Segmented Switch */}
                <div className="inline-flex rounded-lg bg-[#E8EEF5] p-0.5">
                  <button
                    type="button"
                    onClick={() => updatePrefs({ lang: 'en' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      prefs.lang === 'en'
                        ? 'bg-white text-[#003082] shadow-xs'
                        : 'text-[#526075] hover:text-[#0F1B2D]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePrefs({ lang: 'nl' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      prefs.lang === 'nl'
                        ? 'bg-white text-[#003082] shadow-xs'
                        : 'text-[#526075] hover:text-[#0F1B2D]'
                    }`}
                  >
                    NL
                  </button>
                </div>

                {/* Colorblind-Safe Palette Toggle */}
                <button
                  type="button"
                  aria-pressed={prefs.colorblind}
                  onClick={() => updatePrefs({ colorblind: !prefs.colorblind })}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    prefs.colorblind
                      ? 'border-[#0072B2] bg-[#EBF5FB] text-[#0072B2]'
                      : 'border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8]'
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8]"
                >
                  {prefs.soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#003082]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#94A3B8]" />
                  )}
                </button>
              </div>
            </div>

            {/* Featured Flagship Spotlight: SPOOR-DLE */}
            <section
              className={`mb-10 grid grid-cols-1 items-stretch gap-6 rounded-2xl border p-6 shadow-xs transition-colors lg:grid-cols-12 lg:p-8 ${
                spoordleDone
                  ? prefs.colorblind
                    ? 'border-[#0072B2]/45 bg-[#EFF6FF]'
                    : 'border-[#0D9488]/45 bg-[#F2FBF7]'
                  : 'border-[#D4DCE6] bg-white'
              }`}
            >
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-xs font-semibold text-[#003082]">
                      {t.featuredDaily} · {today}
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
                  <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F1B2D] sm:text-4xl">
                    {getGameName(featuredMeta, prefs.lang)}
                  </h1>
                  <p className="mt-3 max-w-xl text-base leading-relaxed text-[#526075]">
                    {prefs.lang === 'nl' ? featuredMeta.subtitleNl : featuredMeta.subtitleEn}.{' '}
                    {prefs.lang === 'nl'
                      ? 'Schat de NS-reistijd tussen vijf Nederlandse stations uit 2.500 echte trajecten, verdien tot 1.000 punten per rit en pak +250 bonuspunten met het juiste overstapstation.'
                      : 'Estimate NS train travel times across 5 daily routes from 2,500 real Dutch journeys, earn up to 1,000 points per route, and score +250 bonus points for the transfer station.'}
                  </p>

                  {spoordleDone && spoordleToday ? (
                    <div className="mt-5 max-w-md rounded-xl border border-black/5 bg-white/80 p-3.5">
                      <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                        <span className={doneTextClass}>
                          {spoordleToday.score.toLocaleString('nl-NL')} /{' '}
                          {spoordleToday.maxScore.toLocaleString('nl-NL')} pts
                        </span>
                        <span className="text-[#526075]">{spoordlePct}%</span>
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
                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#526075]">
                      <span>{t.notPlayed}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {prefs.lang === 'nl' ? '5 NS-trajecten' : '5 NS routes'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {prefs.lang === 'nl'
                          ? '±5m = 1.000 pt · Overstap +250 pt'
                          : '±5m = 1,000 pts · Transfer +250 pts'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => launchDailyGame('spoordle')}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#002366]"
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
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-4 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
                  >
                    <span>
                      {prefs.lang === 'nl' ? 'Daag vrienden uit' : 'Challenge Friends'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <RouteMap
                  route={todaySpoordlePreview}
                  revealed={false}
                  colorblind={prefs.colorblind}
                  lang={prefs.lang}
                  compact
                  className="h-56 lg:h-full lg:min-h-[250px]"
                />
              </div>
            </section>

            {/* Global Geography Games Grid */}
            <section aria-labelledby="global-games-heading">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2
                    id="global-games-heading"
                    className="font-display text-2xl font-bold tracking-tight text-[#0F1B2D]"
                  >
                    {t.globalSuite}
                  </h2>
                  <span className="font-mono text-xs font-semibold text-[#526075] tabular-nums">
                    {completedTodayCount} / {GAMES_CATALOG.length}{' '}
                    {prefs.lang === 'nl' ? 'voltooid' : 'completed'} ({dailyCompletionPct}%)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={startDailyGauntlet}
                  className="text-sm font-semibold text-[#003082] underline decoration-[#F5B700] decoration-2 underline-offset-4 hover:text-[#002366]"
                >
                  {prefs.lang === 'nl'
                    ? 'Speel alle openstaande dagelijkse spellen achter elkaar →'
                    : 'Chain all unplayed dailies in the Daily Gauntlet →'}
                </button>
              </div>

              {/* Overall Daily Completion Progress Bar */}
              <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${doneBarFillClass}`}
                  style={{ width: `${dailyCompletionPct}%` }}
                />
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
                        className="group flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 text-left transition-all hover:border-[#003082] hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082]"
                      >
                        <div>
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] transition-colors group-hover:bg-[#003082] group-hover:text-white">
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                              {t.notPlayed}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                            {getGameName(game, prefs.lang)}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-[#526075]">
                            {prefs.lang === 'nl' ? game.subtitleNl : game.subtitleEn}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#EDF1F6] pt-3 text-xs font-semibold text-[#003082]">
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
                      ? 'border-[#0072B2]/45 bg-[#EFF6FF] text-[#0072B2]'
                      : 'border-[#0D9488]/45 bg-[#F2FBF7] text-[#047857]'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${doneBadgeClass}`}
                  >
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-base font-bold text-[#0F1B2D]">
                      {prefs.lang === 'nl'
                        ? 'Alle dagelijkse spellen voltooid!'
                        : 'All daily geography games completed!'}
                    </p>
                    <p className="text-xs text-[#526075]">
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
                  <div className="mb-4 flex items-center gap-2.5 border-t border-[#DCE3EC] pt-6">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md ${doneBadgeClass}`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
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

                            <h3 className="font-display text-lg font-bold text-[#0F1B2D]">
                              {getGameName(game, prefs.lang)}
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-[#526075]">
                              {prefs.lang === 'nl' ? game.subtitleNl : game.subtitleEn}
                            </p>

                            {/* Score Progress Bar */}
                            <div className="mt-4">
                              <div className="flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                                <span className={doneTextClass}>
                                  {progress.score.toLocaleString()} / {maxPts.toLocaleString()} pts
                                </span>
                                <span className="text-[#526075]">{pct}%</span>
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
                            className={`mt-4 flex items-center justify-between border-t border-black/10 pt-3 text-xs font-semibold ${doneTextClass}`}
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
      </main>

      {/* Daily Gauntlet Combined Summary Modal */}
      {showGauntletSummary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.gauntletComplete}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/45 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0F1B2D]">
                {t.gauntletComplete}
              </h2>
              <button
                type="button"
                aria-label="Close gauntlet summary"
                onClick={() => setShowGauntletSummary(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#526075]">{t.gauntletSubtitle}</p>

            <pre className="mt-4 overflow-x-auto rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-4 font-mono text-xs leading-relaxed text-[#0F1B2D]">
              {gauntletShareText}
            </pre>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(gauntletShareText);
                  } catch {
                    // ignore
                  }
                  setCopiedGauntlet(true);
                  setTimeout(() => setCopiedGauntlet(false), 2000);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366]"
              >
                {copiedGauntlet ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedGauntlet ? t.copied : t.shareResult}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
