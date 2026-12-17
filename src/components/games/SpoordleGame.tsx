import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  EyeOff,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  Link2,
  MapPin,
  MessageCircle,
  RotateCcw,
  Share2,
  TrainFront,
  Trophy,
  XCircle,
} from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import { getSpoordleRouteFact } from '../../data/geoFacts';
import { downloadOrShareScoreCardPng } from '../../utils/scoreCardPng';
import {
  BONUS_SCORE,
  DAILY_ROUNDS,
  HINT_PENALTY,
  MAX_TIME_SCORE,
  PracticeDifficulty,
  PracticeFilter,
  RouteItem,
  SPOORDLE_ROUTES,
  SURVIVAL_MARGIN_MINUTES,
  SURVIVAL_MAX_LIVES,
  SpoordleRoundScore,
  buildSpoordleShareText,
  calculateTimeScore,
  checkTransferGuess,
  cleanStationName,
  filterPracticeRoutes,
  formatDiffLabel,
  formatShortDateForDay,
  formatTime,
  generateDailyRoutes,
  generateSpoordleRoutes,
  getAllStations,
  getDayNumber,
  getIsoDateForDay,
  getMaxScoreForRoutes,
  getPerformanceRank,
  getRouteHintText,
  getScoreTier,
} from '../../engine/spoordleLogic';
import {
  SpoordleDayRecord,
  SpoordleInProgressRun,
  clearSpoordleInProgress,
  computeSpoordleStats,
  loadSpoordleHistory,
  loadSpoordleInProgressMap,
  loadSpoordleSurvivalBest,
  saveSpoordleDayRecord,
  saveSpoordleInProgress,
  updateSpoordleSurvivalBest,
} from '../../utils/spoordleStorage';
import { playMiss, playSuccess, playTick } from '../../utils/sound';
import {
  buildWhatsAppShareUrl,
  canNativeShareText,
  copyTextToClipboard,
  shareTextNatively,
} from '../../utils/shareUtils';
import { GameLandingGuide } from '../GameLandingGuide';
import { useGameSessionContext } from '../GameSessionContext';
import { RouteMap } from './spoordle/RouteMap';
import { SpoordleArchiveView, SpoordleHomeView, SpoordleStatsView } from './spoordle/SpoordleViews';
import { TimeInput } from './spoordle/TimeInput';
import { TransferAutocomplete } from './spoordle/TransferAutocomplete';
import { TripTimeline } from './spoordle/TripTimeline';

export interface SpoordleFriendChallenge {
  code: string;
  targetScore?: number;
  challengerName?: string;
}

interface SpoordleGameProps {
  seed: string;
  modeLabel: string;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  playerName?: string;
  onBack: () => void;
  onComplete?: (score: number, maxScore: number, emojiRows: string[]) => void;
  onCompleteDate?: (dateKey: string, score: number, maxScore: number, emojiRows: string[]) => void;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  nextDailyLabel?: string;
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
  // Optional flags for direct entry vs spoordle.nl dashboard
  hardMode?: boolean;
  isPracticeMode?: boolean;
  autoStartPlay?: boolean;
  initialChallenge?: SpoordleFriendChallenge | null;
  isFriendChallenge?: boolean;
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: {
    guessedMinutes: number;
    transferStationId: string | null;
    transferBonus: number;
    score: number;
  }) => void;
}

type SpoordleTab = 'start' | 'archive' | 'stats' | 'play';
type ActiveRunKind = 'daily' | 'practice' | 'survival' | 'challenge';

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

function generateChallengeCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function buildFriendChallengeUrl(
  code: string,
  score?: number,
  challengerName?: string
): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('spoordleChallenge', code);
  if (typeof score === 'number') url.searchParams.set('target', String(score));
  if (challengerName) url.searchParams.set('by', challengerName);
  return url.toString();
}

export const SpoordleGame: React.FC<SpoordleGameProps> = ({
  seed,
  modeLabel,
  lang,
  colorblind,
  soundEnabled,
  playerName = 'Speler',
  onBack,
  onComplete,
  onCompleteDate,
  onPlayNewSeed,
  onNextGauntlet,
  nextDailyLabel,
  gauntletProgress,
  statsSummary,
  hardMode = false,
  isPracticeMode = false,
  autoStartPlay = false,
  initialChallenge = null,
  isFriendChallenge = false,
  singleRoundMode = false,
  onMultiplayerSubmit,
}) => {
  const t = UI_TEXT[lang];
  const sessionCtx = useGameSessionContext();
  const meta = GAMES_CATALOG.find((g) => g.id === 'spoordle')!;
  const allStations = useMemo(() => getAllStations(SPOORDLE_ROUTES), []);

  const isIsoDateSeed = /^\d{4}-\d{2}-\d{2}$/.test(seed);
  const isSeededChallengeRun = Boolean(
    isFriendChallenge || (gauntletProgress && !isIsoDateSeed && !singleRoundMode)
  );
  const todayDayNum = useMemo(() => getDayNumber(new Date()), []);
  const seedDayNum = useMemo(
    () => (isIsoDateSeed ? getDayNumber(seed) : todayDayNum),
    [isIsoDateSeed, seed, todayDayNum]
  );

  // Determine whether to open directly into gameplay or on the spoordle.nl Start dashboard
  const directPlay = Boolean(
    singleRoundMode || gauntletProgress || isPracticeMode || autoStartPlay || initialChallenge
  );

  const [activeTab, setActiveTab] = useState<SpoordleTab>(() => (directPlay ? 'play' : 'start'));
  const [countdown, setCountdown] = useState(() => getTimeToMidnight());

  // Persisted Spoor-dle history, in-progress runs, and survival high score
  const [history, setHistory] = useState<Record<number, SpoordleDayRecord>>(() =>
    loadSpoordleHistory()
  );
  const [inProgressMap, setInProgressMap] = useState<Record<number, SpoordleInProgressRun>>(() =>
    loadSpoordleInProgressMap()
  );
  const [survivalBest, setSurvivalBest] = useState(() => loadSpoordleSurvivalBest());

  // Practice & mode configuration
  const [practiceFilter, setPracticeFilter] = useState<PracticeFilter>('all');
  const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>('all');
  const [blindMode, setBlindMode] = useState(hardMode);

  // Active gameplay session state
  const [runKind, setRunKind] = useState<ActiveRunKind>(() => {
    if (initialChallenge || isSeededChallengeRun) return 'challenge';
    if (isPracticeMode) return 'practice';
    return 'daily';
  });
  const [activeDayNum, setActiveDayNum] = useState<number>(seedDayNum);
  const [activeChallenge, setActiveChallenge] = useState<SpoordleFriendChallenge | null>(
    initialChallenge
  );
  const [practiceCounter, setPracticeCounter] = useState(0);

  const [routes, setRoutes] = useState<RouteItem[]>(() => {
    if (singleRoundMode) return generateSpoordleRoutes(seed, 1, SPOORDLE_ROUTES);
    if (initialChallenge) {
      return generateSpoordleRoutes(`challenge:${initialChallenge.code}`, DAILY_ROUNDS, SPOORDLE_ROUTES);
    }
    if (isSeededChallengeRun) {
      return generateSpoordleRoutes(seed, DAILY_ROUNDS, SPOORDLE_ROUTES);
    }
    if (isPracticeMode) {
      return generateSpoordleRoutes(`${seed}-p-all-all-0`, DAILY_ROUNDS, SPOORDLE_ROUTES);
    }
    return isIsoDateSeed
      ? generateSpoordleRoutes(seed, DAILY_ROUNDS, SPOORDLE_ROUTES)
      : generateDailyRoutes(seedDayNum, SPOORDLE_ROUTES);
  });

  const [roundIdx, setRoundIdx] = useState(0);
  const [scores, setScores] = useState<SpoordleRoundScore[]>([]);
  const [guessMinutes, setGuessMinutes] = useState(60);
  const [phase, setPhase] = useState<'guess' | 'bonus' | 'summary'>('guess');
  const [hintUsed, setHintUsed] = useState(false);
  const [livesRemaining, setLivesRemaining] = useState(SURVIVAL_MAX_LIVES);
  const [transferInput, setTransferInput] = useState('');
  const [transferFeedback, setTransferFeedback] = useState<'correct' | 'wrong' | 'skipped' | null>(
    null
  );
  const [finished, setFinished] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedChallengeLink, setCopiedChallengeLink] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // Live countdown ticker for Vandaag op het bord
  useEffect(() => {
    if (singleRoundMode) return;
    const id = setInterval(() => setCountdown(getTimeToMidnight()), 1000);
    return () => clearInterval(id);
  }, [singleRoundMode]);

  // Reset if singleRoundMode seed changes (multiplayer next round)
  useEffect(() => {
    if (!singleRoundMode) return;
    setRoutes(generateSpoordleRoutes(seed, 1, SPOORDLE_ROUTES));
    setRoundIdx(0);
    setScores([]);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
    setFinished(false);
  }, [seed, singleRoundMode]);

  // Helper to reset round input UI
  const resetRoundControls = () => {
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
  };

  // Start or resume a specific daily/archive day (exact spoordle.nl routes)
  const launchDailyDay = useCallback(
    (dayNum: number) => {
      const dayRoutes = generateDailyRoutes(dayNum, SPOORDLE_ROUTES);
      const existingCompleted = history[dayNum];
      if (existingCompleted && !gauntletProgress) {
        setRunKind('daily');
        setActiveDayNum(dayNum);
        setActiveChallenge(null);
        setRoutes(dayRoutes);
        setScores(existingCompleted.scores);
        setRoundIdx(Math.max(0, existingCompleted.scores.length - 1));
        setFinished(true);
        setExpandedRow(null);
        setActiveTab('play');
        return;
      }

      const savedProgress = inProgressMap[dayNum];
      setRunKind('daily');
      setActiveDayNum(dayNum);
      setActiveChallenge(null);
      setRoutes(dayRoutes);
      setFinished(false);
      setExpandedRow(null);
      resetRoundControls();

      if (savedProgress && savedProgress.scores.length > 0 && savedProgress.scores.length < DAILY_ROUNDS) {
        setScores(savedProgress.scores);
        setRoundIdx(Math.min(DAILY_ROUNDS - 1, savedProgress.roundIdx));
      } else {
        setScores([]);
        setRoundIdx(0);
      }
      setActiveTab('play');
    },
    [gauntletProgress, history, inProgressMap]
  );

  const viewCompletedDay = useCallback(
    (dayNum: number) => {
      const rec = history[dayNum];
      if (!rec) {
        launchDailyDay(dayNum);
        return;
      }
      const dayRoutes = generateDailyRoutes(dayNum, SPOORDLE_ROUTES);
      setRunKind('daily');
      setActiveDayNum(dayNum);
      setActiveChallenge(null);
      setRoutes(dayRoutes);
      setScores(rec.scores);
      setRoundIdx(Math.max(0, rec.scores.length - 1));
      setFinished(true);
      setExpandedRow(null);
      setActiveTab('play');
    },
    [history, launchDailyDay]
  );

  // Start Survival ("Blijf op het spoor" — 3 lives, ±15m margin)
  const launchSurvival = useCallback(() => {
    const nextCounter = practiceCounter + 1;
    setPracticeCounter(nextCounter);
    setRunKind('survival');
    setActiveChallenge(null);
    setRoutes(generateSpoordleRoutes(`surv-${Date.now()}-${nextCounter}`, 1, SPOORDLE_ROUTES));
    setRoundIdx(0);
    setScores([]);
    setLivesRemaining(SURVIVAL_MAX_LIVES);
    setFinished(false);
    setExpandedRow(null);
    resetRoundControls();
    setActiveTab('play');
  }, [practiceCounter]);

  // Start Friend Challenge ("Daag een vriend uit" — 5 fixed random routes + shareable URL)
  const launchFriendChallenge = useCallback(() => {
    const code = generateChallengeCode();
    const challengeRoutes = generateSpoordleRoutes(`challenge:${code}`, DAILY_ROUNDS, SPOORDLE_ROUTES);
    setRunKind('challenge');
    setActiveChallenge({ code });
    setRoutes(challengeRoutes);
    setRoundIdx(0);
    setScores([]);
    setFinished(false);
    setExpandedRow(null);
    resetRoundControls();
    setActiveTab('play');
  }, []);

  // Start Practice set ("Oefenmodus")
  const launchPractice = useCallback(
    (filterOverride?: PracticeFilter, diffOverride?: PracticeDifficulty) => {
      const f = filterOverride ?? practiceFilter;
      const d = diffOverride ?? practiceDifficulty;
      const nextCounter = practiceCounter + 1;
      setPracticeCounter(nextCounter);
      const pool = filterPracticeRoutes(SPOORDLE_ROUTES, f, d);
      const effectivePool = pool.length > 0 ? pool : SPOORDLE_ROUTES;
      setRunKind('practice');
      setActiveChallenge(null);
      setRoutes(
        generateSpoordleRoutes(
          `p-${f}-${d}-${Date.now()}-${nextCounter}`,
          DAILY_ROUNDS,
          effectivePool
        )
      );
      setRoundIdx(0);
      setScores([]);
      setFinished(false);
      setExpandedRow(null);
      resetRoundControls();
      setActiveTab('play');
    },
    [practiceCounter, practiceDifficulty, practiceFilter]
  );

  // If opened directly into a daily/archive day (e.g., via Archive calendar), hydrate completed or saved progress
  useEffect(() => {
    if (
      !directPlay ||
      singleRoundMode ||
      isPracticeMode ||
      initialChallenge ||
      isFriendChallenge ||
      gauntletProgress
    ) {
      return;
    }
    const completed = history[seedDayNum];
    if (completed && completed.scores.length > 0 && scores.length === 0) {
      setScores(completed.scores);
      setRoundIdx(Math.max(0, completed.scores.length - 1));
      setFinished(true);
      return;
    }
    const saved = inProgressMap[seedDayNum];
    if (saved && saved.scores.length > 0 && saved.scores.length < DAILY_ROUNDS && scores.length === 0) {
      setScores(saved.scores);
      setRoundIdx(Math.min(DAILY_ROUNDS - 1, saved.roundIdx));
    }
    // Run only once on initial mount for direct daily/archive entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const survivalMode = runKind === 'survival';
  const route = routes[roundIdx] ?? SPOORDLE_ROUTES[0];
  const currentScoreObj = scores[roundIdx];
  const runningTotal = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
  const startName = cleanStationName(route.vertrek);
  const endName = cleanStationName(route.aankomst);
  const hasTransfer = Boolean(route.overstappen && route.overstappen.length > 0);
  const totalFixedRounds = survivalMode ? null : routes.length;
  const isFinalFixedRound = totalFixedRounds !== null && roundIdx === totalFixedRounds - 1;
  const isSurvivalGameOver = survivalMode && livesRemaining <= 0;
  const mapRevealed = phase === 'summary' || (phase === 'bonus' && !hasTransfer);

  const persistDailyProgress = useCallback(
    (nextScores: SpoordleRoundScore[], nextRoundIndex: number) => {
      if (runKind !== 'daily' || singleRoundMode) return;
      const run: SpoordleInProgressRun = {
        dayNum: activeDayNum,
        dateKey: getIsoDateForDay(activeDayNum),
        roundIdx: nextRoundIndex,
        scores: nextScores,
        updatedAt: Date.now(),
      };
      saveSpoordleInProgress(run);
      setInProgressMap((prev) => ({ ...prev, [activeDayNum]: run }));
    },
    [activeDayNum, runKind, singleRoundMode]
  );

  const handleUseHint = () => {
    if (phase !== 'guess' || hintUsed) return;
    setHintUsed(true);
    playTick(soundEnabled);
  };

  const finalizeSingleRoundMultiplayer = useCallback(
    (entry: SpoordleRoundScore, guessedTransfer: string | null) => {
      if (!singleRoundMode || !onMultiplayerSubmit) return;
      onMultiplayerSubmit({
        guessedMinutes: entry.guess,
        transferStationId: guessedTransfer,
        transferBonus: entry.bonusScore,
        score: entry.timeScore + entry.bonusScore,
      });
    },
    [singleRoundMode, onMultiplayerSubmit]
  );

  const handleSubmitTime = () => {
    if (!route || phase !== 'guess') return;

    const { timeScore, diff, isPerfect } = calculateTimeScore(
      guessMinutes,
      route.reistijd,
      hintUsed
    );
    const lifeLost = survivalMode && diff > SURVIVAL_MARGIN_MINUTES;
    if (lifeLost) {
      setLivesRemaining((prev) => Math.max(0, prev - 1));
    }

    const roundEntry: SpoordleRoundScore = {
      timeScore,
      bonusScore: 0,
      guess: guessMinutes,
      realTime: route.reistijd,
      vertrek: startName,
      aankomst: endName,
      hadTransfer: hasTransfer,
      transferCorrect: false,
      hintUsed,
      lifeLost,
    };

    const nextScores = [...scores];
    nextScores[roundIdx] = roundEntry;
    setScores(nextScores);

    if (isPerfect || timeScore >= 650) {
      playSuccess(soundEnabled);
    } else {
      playMiss(soundEnabled);
    }

    if (hasTransfer) {
      setPhase('bonus');
    } else {
      setPhase('summary');
      if (roundIdx + 1 < routes.length) {
        persistDailyProgress(nextScores, roundIdx + 1);
      }
      finalizeSingleRoundMultiplayer(roundEntry, null);
    }
  };

  const handleSubmitBonus = () => {
    if (!route || phase !== 'bonus') return;
    const raw = transferInput.trim();
    if (!raw) return;

    const isCorrect = checkTransferGuess(raw, route.overstappen);
    const bonus = isCorrect ? BONUS_SCORE : 0;

    if (isCorrect) {
      playSuccess(soundEnabled);
      setTransferFeedback('correct');
    } else {
      playMiss(soundEnabled);
      setTransferFeedback('wrong');
    }

    const existing = scores[roundIdx];
    const updatedEntry: SpoordleRoundScore | undefined = existing
      ? {
          ...existing,
          bonusScore: bonus,
          transferCorrect: isCorrect,
        }
      : undefined;

    if (updatedEntry) {
      const nextScores = [...scores];
      nextScores[roundIdx] = updatedEntry;
      setScores(nextScores);
      if (roundIdx + 1 < routes.length) {
        persistDailyProgress(nextScores, roundIdx + 1);
      }
      finalizeSingleRoundMultiplayer(updatedEntry, cleanStationName(raw));
    }

    setPhase('summary');
  };

  const handleSkipBonus = () => {
    if (phase !== 'bonus') return;
    setTransferFeedback('skipped');
    setPhase('summary');
    const existing = scores[roundIdx];
    if (existing) {
      if (roundIdx + 1 < routes.length) {
        persistDailyProgress(scores, roundIdx + 1);
      }
      finalizeSingleRoundMultiplayer(existing, null);
    }
  };

  const completeSession = useCallback(
    (finalScores: SpoordleRoundScore[], finalRoutes: RouteItem[]) => {
      setFinished(true);
      playSuccess(soundEnabled);
      const total = finalScores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
      const maxTotal = getMaxScoreForRoutes(finalRoutes);
      const emojiRows = finalScores.map((r, i) => {
        const tier = getScoreTier(r.timeScore, lang);
        const diff = Math.abs(r.guess - r.realTime);
        const bonusIcon = r.hadTransfer ? (r.bonusScore > 0 ? ' 🚉' : ' ⬜') : '';
        return `R${i + 1} ${tier.emoji} ±${diff}m${bonusIcon} (${r.timeScore + r.bonusScore})`;
      });

      if (runKind === 'daily' && !isSeededChallengeRun) {
        const dateKey = getIsoDateForDay(activeDayNum);
        clearSpoordleInProgress(activeDayNum);
        setInProgressMap((prev) => {
          const next = { ...prev };
          delete next[activeDayNum];
          return next;
        });
        const updatedHistory = saveSpoordleDayRecord({
          dayNum: activeDayNum,
          dateKey,
          totalScore: total,
          maxScore: maxTotal,
          scores: finalScores,
          completedAt: Date.now(),
        });
        setHistory(updatedHistory);
        if (onCompleteDate) {
          onCompleteDate(dateKey, total, maxTotal, emojiRows);
        } else if (activeDayNum === seedDayNum) {
          onComplete?.(total, maxTotal, emojiRows);
        }
      } else if (runKind === 'survival') {
        const updated = updateSpoordleSurvivalBest(finalScores.length, total);
        setSurvivalBest(updated);
      } else if (isSeededChallengeRun) {
        onComplete?.(total, maxTotal, emojiRows);
      }
    },
    [activeDayNum, isSeededChallengeRun, lang, onComplete, onCompleteDate, runKind, seedDayNum, soundEnabled]
  );

  const handleNextRound = useCallback(() => {
    if (singleRoundMode) return;

    if (survivalMode) {
      if (livesRemaining <= 0) {
        completeSession(scores, routes);
        return;
      }
      const nextList = generateSpoordleRoutes(
        `surv-${practiceCounter}-r${roundIdx + 1}-${Date.now()}`,
        1,
        SPOORDLE_ROUTES
      );
      const nextRoute = nextList[0];
      setRoutes((prev) => [...prev, nextRoute]);
      setRoundIdx((i) => i + 1);
      resetRoundControls();
      return;
    }

    if (roundIdx + 1 >= routes.length) {
      completeSession(scores, routes);
      return;
    }

    setRoundIdx((i) => i + 1);
    resetRoundControls();
  }, [
    completeSession,
    livesRemaining,
    practiceCounter,
    roundIdx,
    routes,
    scores,
    singleRoundMode,
    survivalMode,
  ]);

  // Enter shortcut to advance when in summary phase (ignores focused controls & open rules)
  useEffect(() => {
    if (activeTab !== 'play' || phase !== 'summary' || finished || singleRoundMode || showRules) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      handleNextRound();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeTab, phase, finished, singleRoundMode, showRules, handleNextRound]);

  const spoordleStats = useMemo(
    () => computeSpoordleStats(history, survivalBest, todayDayNum),
    [history, survivalBest, todayDayNum]
  );

  const todayRecord = history[todayDayNum] ?? null;
  const todayInProgress = inProgressMap[todayDayNum] ?? null;

  const activeModeLabel = useMemo(() => {
    if (gauntletProgress) return modeLabel;
    if (runKind === 'survival') {
      return lang === 'nl' ? 'Blijf op het spoor (Survival)' : 'Stay on Track (Survival)';
    }
    if (runKind === 'challenge') {
      return lang === 'nl' ? 'Vriendenuitdaging' : 'Friend Challenge';
    }
    if (runKind === 'practice') {
      return lang === 'nl' ? 'Oefenmodus' : 'Practice Mode';
    }
    return lang === 'nl'
      ? `Dag #${activeDayNum} · ${formatShortDateForDay(activeDayNum, lang)}`
      : `Day #${activeDayNum} · ${formatShortDateForDay(activeDayNum, lang)}`;
  }, [activeDayNum, gauntletProgress, lang, modeLabel, runKind]);

  const tier = currentScoreObj ? getScoreTier(currentScoreObj.timeScore, lang) : null;
  const hintText = getRouteHintText(route, lang);

  // Comparison bar positions for Phase 2
  const maxBarScale = Math.max(route.reistijd, guessMinutes, 60) * 1.15;
  const guessPct = Math.min(98, Math.max(2, (guessMinutes / maxBarScale) * 100));
  const realPct = Math.min(98, Math.max(2, (route.reistijd / maxBarScale) * 100));

  const matchingPracticeCount = useMemo(
    () => filterPracticeRoutes(SPOORDLE_ROUTES, practiceFilter, practiceDifficulty).length,
    [practiceFilter, practiceDifficulty]
  );

  // -------------------------------------------------------------------------
  // SPOOR-DLE TOP SUB-NAVIGATION (MATCHING SPOORDLE.NL: Start | Archief | Statistieken | Hervat rit)
  // -------------------------------------------------------------------------
  const spoordleSubNav = !singleRoundMode && !gauntletProgress && (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE4EE] bg-white px-4 py-3 shadow-xs dark:border-[#243247] dark:bg-[#111B2E]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F1B2D] transition-colors hover:bg-[#EFF3F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>dailyglobe.nl</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('start')}
          className="inline-flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-[#003082] dark:text-white"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#FFC917] text-[#003082]">
            <TrainFront className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Spoor-dle</span>
        </button>
      </div>

      {/* Start | Archief | Statistieken tabs */}
      <nav aria-label="Spoor-dle navigation" className="flex items-center gap-1">
        {(
          [
            { id: 'start', nl: 'Start', en: 'Start' },
            { id: 'archive', nl: 'Archief', en: 'Archive' },
            { id: 'stats', nl: 'Statistieken', en: 'Statistics' },
          ] as const
        ).map((tab) => {
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`spoordle-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                isCurrent
                  ? 'border-b-2 border-[#003082] bg-[#EEF3FA] text-[#003082] dark:border-[#FFC917] dark:bg-[#1E3A5F]/60 dark:text-white'
                  : 'text-[#526582] hover:bg-[#F4F6FA] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-white'
              }`}
            >
              {lang === 'nl' ? tab.nl : tab.en}
            </button>
          );
        })}
      </nav>

      {/* Primary Right Action Button ("Hervat rit" / "Speel vandaag" / "Bekijk uitslag") */}
      <div className="flex items-center gap-2">
        {activeTab === 'play' && (
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" />
            <span>{t.rules}</span>
          </button>
        )}
        <button
          type="button"
          data-testid="spoordle-resume-btn"
          onClick={() => {
            if (activeTab === 'play' && !finished) return;
            if (todayRecord) viewCompletedDay(todayDayNum);
            else launchDailyDay(todayDayNum);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
        >
          <span>
            {todayRecord
              ? lang === 'nl'
                ? 'Bekijk vandaag'
                : 'Today’s result'
              : todayInProgress || (activeTab === 'play' && !finished)
                ? lang === 'nl'
                  ? 'Hervat rit'
                  : 'Resume run'
                : lang === 'nl'
                  ? 'Speel vandaag'
                  : 'Play today'}
          </span>
        </button>
      </div>
    </div>
  );

  // -------------------------------------------------------------------------
  // SUB-VIEWS: START / ARCHIEF / STATISTIEKEN
  // -------------------------------------------------------------------------
  if (!singleRoundMode && activeTab !== 'play') {
    return (
      <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
        {spoordleSubNav}
        {activeTab === 'start' && (
          <SpoordleHomeView
            lang={lang}
            todayDayNum={todayDayNum}
            countdown={countdown}
            todayRecord={todayRecord}
            todayInProgress={todayInProgress}
            survivalBestStreak={survivalBest.bestStreak}
            practiceFilter={practiceFilter}
            practiceDifficulty={practiceDifficulty}
            blindMode={blindMode}
            onChangePracticeFilter={setPracticeFilter}
            onChangePracticeDifficulty={setPracticeDifficulty}
            onChangeBlindMode={setBlindMode}
            onStartToday={() => launchDailyDay(todayDayNum)}
            onViewTodayResult={() => viewCompletedDay(todayDayNum)}
            onStartSurvival={launchSurvival}
            onStartFriendChallenge={launchFriendChallenge}
            onStartPractice={() => launchPractice()}
          />
        )}
        {activeTab === 'archive' && (
          <SpoordleArchiveView
            lang={lang}
            todayDayNum={todayDayNum}
            history={history}
            inProgressMap={inProgressMap}
            onPlayDay={launchDailyDay}
            onViewDayResult={viewCompletedDay}
          />
        )}
        {activeTab === 'stats' && (
          <SpoordleStatsView
            lang={lang}
            stats={spoordleStats}
            history={history}
            onViewDayResult={viewCompletedDay}
          />
        )}
        {!isFriendChallenge && (
          <GameLandingGuide
            gameId="spoordle"
            lang={lang}
            onSelectGame={sessionCtx?.onSelectGame}
          />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // ENDVIEW (EXPANDABLE ROUTE MAP & TIMELINE + FRIEND CHALLENGE VERDICT/LINK)
  // -------------------------------------------------------------------------
  if (finished && !singleRoundMode) {
    const totalScore = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
    const maxTotalScore = getMaxScoreForRoutes(routes) || scores.length * MAX_TIME_SCORE;
    const pct = maxTotalScore > 0 ? Math.min(100, Math.round((totalScore / maxTotalScore) * 100)) : 0;
    const rank = getPerformanceRank(pct, lang);
    const challengeShareUrl =
      runKind === 'challenge' && activeChallenge
        ? buildFriendChallengeUrl(activeChallenge.code, totalScore, playerName)
        : undefined;

    const shareText = buildSpoordleShareText({
      modeLabel: activeModeLabel,
      scores,
      maxScore: maxTotalScore,
      lang,
      dayNum: runKind === 'daily' ? activeDayNum : undefined,
      challengeUrl: challengeShareUrl,
    });

    const handleCopy = async () => {
      const ok = await copyTextToClipboard(shareText);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      }
    };

    const handleCopyChallengeUrl = async () => {
      if (!challengeShareUrl) return;
      const ok = await copyTextToClipboard(challengeShareUrl);
      if (ok) {
        setCopiedChallengeLink(true);
        setTimeout(() => setCopiedChallengeLink(false), 2400);
      }
    };

    const friendTarget = activeChallenge?.targetScore;
    const beatFriend =
      typeof friendTarget === 'number' ? totalScore > friendTarget : null;
    const tiedFriend =
      typeof friendTarget === 'number' ? totalScore === friendTarget : false;

    return (
      <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
        {spoordleSubNav}

        {gauntletProgress && (
          <div className="mb-5 flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.backToHub}</span>
            </button>
            <span className="font-mono text-xs font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
              {gauntletProgress.label ?? t.dailyGauntlet} · {gauntletProgress.current} / {gauntletProgress.total}
            </span>
          </div>
        )}

        <div className="mx-auto max-w-3xl space-y-6">
          {/* Friend Challenge Head-to-Head Verdict Banner */}
          {runKind === 'challenge' && typeof friendTarget === 'number' && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm font-semibold ${
                beatFriend
                  ? 'border-[#0D9488]/50 bg-[#ECFDF5] text-[#065F46] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29] dark:text-[#5EEAD4]'
                  : tiedFriend
                    ? 'border-[#F59E0B]/50 bg-[#FFFBEB] text-[#92400E] dark:border-[#FBBF24]/40 dark:bg-[#2A2210] dark:text-[#FCD34D]'
                    : 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#2A1215] dark:text-[#FCA5A5]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 shrink-0" />
                <span>
                  {beatFriend
                    ? lang === 'nl'
                      ? `Je hebt ${activeChallenge?.challengerName ?? 'je vriend'} verslagen!`
                      : `You beat ${activeChallenge?.challengerName ?? 'your friend'}!`
                    : tiedFriend
                      ? lang === 'nl'
                        ? `Gelijkspel tegen ${activeChallenge?.challengerName ?? 'je vriend'}!`
                        : `Exact tie with ${activeChallenge?.challengerName ?? 'your friend'}!`
                      : lang === 'nl'
                        ? `${activeChallenge?.challengerName ?? 'Je vriend'} won deze uitdaging.`
                        : `${activeChallenge?.challengerName ?? 'Your friend'} won this challenge.`}
                </span>
              </div>
              <span className="font-mono-tabular">
                {totalScore.toLocaleString('nl-NL')} vs {friendTarget.toLocaleString('nl-NL')} pt
              </span>
            </div>
          )}

          <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-white shadow-xs dark:border-[#243247] dark:bg-[#111B2E]">
            {/* NS Blue Score Banner */}
            <div className="bg-[#003082] px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-medium text-white/75">
                {survivalMode
                  ? lang === 'nl'
                    ? `Blijf op het spoor (Survival) · ${scores.length} ${scores.length === 1 ? 'rit' : 'ritten'} overleefd`
                    : `Stay on Track (Survival) · ${scores.length} ${scores.length === 1 ? 'route' : 'routes'} survived`
                  : `Spoor-dle · ${activeModeLabel} · ${scores.length} ${lang === 'nl' ? 'trajecten' : 'routes'}`}
              </p>

              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FFC917] sm:text-4xl">
                    {rank.title}
                  </h1>
                  <p className="mt-1 text-sm text-white/85">{rank.subtitle}</p>
                </div>

                <div className="sm:text-right">
                  <p className="font-mono-tabular text-4xl font-bold tracking-tight text-white">
                    {totalScore.toLocaleString('nl-NL')}
                    {!survivalMode && (
                      <span className="text-lg font-medium text-white/65">
                        {' '}
                        / {maxTotalScore.toLocaleString('nl-NL')}
                      </span>
                    )}
                  </p>
                  <p className="font-mono-tabular text-xs font-semibold text-[#FFC917]">
                    {survivalMode
                      ? `${scores.length} ${lang === 'nl' ? 'ritten gespeeld' : 'routes played'}`
                      : `${pct}% ${lang === 'nl' ? 'van maximaal haalbare score' : 'of max possible score'}`}
                  </p>
                </div>
              </div>

              {!survivalMode && (
                <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#FFC917] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>

            {/* Expandable Round-by-Round Breakdown Table */}
            <div className="p-6 sm:p-8">
              {/* Dedicated Friend Challenge Link Card */}
              {challengeShareUrl && (
                <div className="mb-6 rounded-xl border border-[#003082]/25 bg-[#EEF3FA] p-4 dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#003082] dark:text-[#93C5FD]">
                      <Link2 className="h-4 w-4" />
                      <span>
                        {lang === 'nl'
                          ? 'Deel jouw vriendenuitdaging'
                          : 'Share your friend challenge'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyChallengeUrl}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#003082] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      {copiedChallengeLink ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedChallengeLink
                          ? lang === 'nl'
                            ? 'Link gekopieerd!'
                            : 'Link copied!'
                          : lang === 'nl'
                            ? 'Kopieer uitdagingslink'
                            : 'Copy challenge link'}
                      </span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#425470] dark:text-[#CBD5E1]">
                    {lang === 'nl'
                      ? 'Een vriend die deze link opent speelt exact dezelfde 5 ritten en probeert jouw score te verslaan.'
                      : 'Anyone opening this link plays the exact same 5 routes and tries to beat your score.'}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#003082] dark:text-[#93C5FD]">
                  {lang === 'nl' ? 'Overzicht per traject' : 'Round-by-round breakdown'}
                </h2>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Klik op een rit voor kaart & reisadvies'
                    : 'Click any row to inspect map & NS itinerary'}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6ECF4] text-xs font-semibold text-[#64748B] dark:border-[#243247] dark:text-[#94A3B8]">
                      <th className="py-2.5 pr-3">#</th>
                      <th className="py-2.5 pr-3">{lang === 'nl' ? 'Traject' : 'Route'}</th>
                      <th className="py-2.5 pr-3">
                        {lang === 'nl' ? 'Schatting / Echt' : 'Guess / Actual'}
                      </th>
                      <th className="py-2.5 pr-3">{lang === 'nl' ? 'Overstap' : 'Transfer'}</th>
                      <th className="py-2.5 text-right">Score</th>
                      <th className="w-7 py-2.5" aria-label="Details" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF3F8] dark:divide-[#1E293B]">
                    {scores.map((s, idx) => {
                      const playedRoute = routes[idx];
                      const rowTier = getScoreTier(s.timeScore, lang);
                      const roundTotal = s.timeScore + s.bonusScore;
                      const isExpanded = expandedRow === idx;

                      return (
                        <React.Fragment key={idx}>
                          <tr
                            onClick={() => playedRoute && setExpandedRow(isExpanded ? null : idx)}
                            className="cursor-pointer transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#151F32]"
                          >
                            <td className="font-mono-tabular py-3.5 pr-3 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              {idx + 1}
                            </td>
                            <td className="py-3.5 pr-3 font-semibold text-[#0F1B33] dark:text-[#F1F5F9]">
                              <span>
                                {s.vertrek} ➔ {s.aankomst}
                              </span>
                              {s.hintUsed && (
                                <span className="ml-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                                  (hint)
                                </span>
                              )}
                            </td>
                            <td className="font-mono-tabular py-3.5 pr-3 text-xs text-[#425470] dark:text-[#CBD5E1]">
                              {formatTime(s.guess, lang)} / {formatTime(s.realTime, lang)}
                            </td>
                            <td className="py-3.5 pr-3 text-xs">
                              {s.bonusScore > 0 ? (
                                <span className="font-semibold text-[#15803D] dark:text-[#5EEAD4]">
                                  +250 pt
                                </span>
                              ) : s.hadTransfer ? (
                                <span className="text-[#64748B] dark:text-[#94A3B8]">
                                  {lang === 'nl' ? 'Gemist' : 'Missed'}
                                </span>
                              ) : (
                                <span className="text-[#94A3B8] dark:text-[#64748B]">
                                  {lang === 'nl' ? 'Rechtstreeks' : 'Direct'}
                                </span>
                              )}
                            </td>
                            <td className="font-mono-tabular py-3.5 text-right font-bold whitespace-nowrap text-[#003082] dark:text-[#FFC917]">
                              <span className="mr-1.5" aria-hidden="true">
                                {rowTier.emoji}
                              </span>
                              {roundTotal} pt
                            </td>
                            <td className="py-3.5 pl-2 text-right text-[#64748B] dark:text-[#94A3B8]">
                              {isExpanded ? (
                                <ChevronUp className="inline h-4 w-4" />
                              ) : (
                                <ChevronDown className="inline h-4 w-4" />
                              )}
                            </td>
                          </tr>

                          {isExpanded && playedRoute && (
                            <tr>
                              <td colSpan={6} className="bg-[#F8FAFC] p-4 dark:bg-[#0B1220]">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                                  <div className="md:col-span-7">
                                    <RouteMap
                                      route={playedRoute}
                                      allRoutes={SPOORDLE_ROUTES}
                                      revealed={true}
                                      colorblind={colorblind}
                                      lang={lang}
                                      className="h-[230px]"
                                    />
                                  </div>
                                  <div className="md:col-span-5">
                                    <div className="-mt-4">
                                      <TripTimeline route={playedRoute} lang={lang} />
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECF4] pt-6 dark:border-[#243247]">
                {statsSummary && statsSummary.played > 0 ? (
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Beste dagscore:' : 'Best daily score:'}{' '}
                    <strong className="font-mono-tabular text-[#003082] dark:text-[#93C5FD]">
                      {Math.max(statsSummary.bestScore, spoordleStats.bestScore, totalScore).toLocaleString('nl-NL')} pt
                    </strong>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-5 py-3 text-sm font-bold text-[#003082] transition-colors hover:bg-[#eab60e]"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>
                      {copied
                        ? lang === 'nl'
                          ? 'Gekopieerd!'
                          : 'Copied!'
                        : lang === 'nl'
                          ? 'Kopieer scorekaart'
                          : 'Copy score card'}
                    </span>
                  </button>

                  <a
                    href={buildWhatsAppShareUrl(shareText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="spoordle-whatsapp-btn"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534] dark:bg-[#16A34A] dark:hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">WhatsApp</span>
                  </a>

                  {canNativeShareText() && (
                    <button
                      type="button"
                      onClick={() => {
                        void shareTextNatively({
                          title: 'Spoor-dle · dailyglobe.nl',
                          text: shareText,
                        });
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{lang === 'nl' ? 'Deel' : 'Share'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      void downloadOrShareScoreCardPng(
                        {
                          title: 'Spoor-dle',
                          subtitle: activeModeLabel,
                          headline: rank.title,
                          score: totalScore,
                          maxScore: maxTotalScore,
                          rows: scores.map((s, idx) => {
                            const rowTier = getScoreTier(s.timeScore, lang);
                            return `R${idx + 1} ${rowTier.emoji} ${s.vertrek} -> ${s.aankomst}: ${s.timeScore + s.bonusScore} pt`;
                          }),
                          accentColor: '#FFC917',
                          lang,
                        },
                        `dailyglobe-spoordle-${activeDayNum}.png`
                      );
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                  >
                    <Download className="h-4 w-4" />
                    <span>{lang === 'nl' ? 'Deel als PNG' : 'Save PNG'}</span>
                  </button>

                  {onNextGauntlet && (
                    <button
                      type="button"
                      onClick={onNextGauntlet}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <span>{gauntletProgress?.nextLabel ?? nextDailyLabel ?? t.nextGauntlet}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  {!gauntletProgress &&
                    (runKind === 'practice' || runKind === 'survival' || runKind === 'challenge' || onPlayNewSeed) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (runKind === 'survival') launchSurvival();
                        else if (runKind === 'challenge') launchFriendChallenge();
                        else if (runKind === 'practice') launchPractice();
                        else onPlayNewSeed?.();
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>
                        {runKind === 'survival'
                          ? lang === 'nl'
                            ? 'Opnieuw Survival'
                            : 'Play Survival Again'
                          : runKind === 'challenge'
                            ? lang === 'nl'
                              ? 'Nieuwe uitdaging'
                              : 'New challenge'
                            : t.playAgain}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => (gauntletProgress ? onBack() : setActiveTab('start'))}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                  >
                    <span>
                      {gauntletProgress
                        ? t.backToHub
                        : lang === 'nl'
                          ? 'Terug naar Start'
                          : 'Back to Start'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Share Preview */}
              <div className="mt-5 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? 'Voorbeeld deelbericht' : 'Shareable emoji summary'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#003082] hover:underline dark:text-[#93C5FD]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{lang === 'nl' ? 'Kopieer tekst' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="font-mono-tabular whitespace-pre-wrap break-all text-xs leading-relaxed text-[#334666] dark:text-[#CBD5E1]">
                  {shareText}
                </pre>
              </div>
            </div>
          </section>
        </div>

        {!isFriendChallenge && (
          <GameLandingGuide
            gameId="spoordle"
            lang={lang}
            onSelectGame={sessionCtx?.onSelectGame}
          />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // ACTIVE GAMEPLAY ARENA
  // -------------------------------------------------------------------------
  const playArena = (
    <div className="space-y-5">
      {/* Friend Challenge Banner when playing a friend's link */}
      {runKind === 'challenge' && activeChallenge && !singleRoundMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#003082]/25 bg-[#EEF3FA] px-4 py-3 text-xs dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/40">
          <div className="flex items-center gap-2 font-semibold text-[#003082] dark:text-[#93C5FD]">
            <Share2 className="h-4 w-4" />
            <span>
              {typeof activeChallenge.targetScore === 'number'
                ? lang === 'nl'
                  ? `Uitdaging van ${activeChallenge.challengerName ?? 'een vriend'} · Te verslaan: ${activeChallenge.targetScore.toLocaleString('nl-NL')} pt`
                  : `Challenge from ${activeChallenge.challengerName ?? 'a friend'} · Score to beat: ${activeChallenge.targetScore.toLocaleString('nl-NL')} pts`
                : lang === 'nl'
                  ? `Vriendenuitdaging #${activeChallenge.code.toUpperCase()} · Speel alle 5 ritten en deel de link!`
                  : `Friend Challenge #${activeChallenge.code.toUpperCase()} · Finish all 5 routes and share your link!`}
            </span>
          </div>
          {typeof activeChallenge.targetScore !== 'number' && (
            <button
              type="button"
              onClick={async () => {
                const url = buildFriendChallengeUrl(activeChallenge.code, undefined, playerName);
                try {
                  await navigator.clipboard.writeText(url);
                } catch {
                  // ignore
                }
                setCopiedChallengeLink(true);
                setTimeout(() => setCopiedChallengeLink(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-bold text-[#003082] shadow-xs hover:bg-[#F8FAFC] dark:bg-[#0F172A] dark:text-[#93C5FD]"
            >
              {copiedChallengeLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              <span>
                {copiedChallengeLink
                  ? lang === 'nl'
                    ? 'Link gekopieerd'
                    : 'Link copied'
                  : lang === 'nl'
                    ? 'Kopieer link'
                    : 'Copy link'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Practice Configurator Bar (when in Practice Mode) */}
      {runKind === 'practice' && !singleRoundMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE4EE] bg-white px-4 py-3 text-xs dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-[#EFF3F8] p-1 dark:bg-[#1E293B]">
              {(
                [
                  { id: 'all', nl: 'Alle ritten', en: 'All routes' },
                  { id: 'direct', nl: 'Rechtstreeks', en: 'Direct' },
                  { id: 'transfer', nl: 'Met overstap', en: 'Transfer' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPracticeFilter(opt.id);
                    launchPractice(opt.id, practiceDifficulty);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                    practiceFilter === opt.id
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526582] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap rounded-lg bg-[#EFF3F8] p-1 dark:bg-[#1E293B]">
              {(
                [
                  { id: 'all', nl: 'Heel NL', en: 'All NL' },
                  { id: 'major', nl: 'Grote stations', en: 'Major hubs' },
                  { id: 'short', nl: 'Kort ≤45m', en: 'Short ≤45m' },
                  { id: 'long', nl: 'Lang ≥90m', en: 'Long ≥90m' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPracticeDifficulty(opt.id);
                    launchPractice(practiceFilter, opt.id);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                    practiceDifficulty === opt.id
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526582] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={launchSurvival}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#334666] transition-colors hover:border-[#003082] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#CBD5E1] dark:hover:border-[#60A5FA]"
            >
              <Flame className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F87171]" />
              <span>{lang === 'nl' ? 'Blijf op het spoor' : 'Survival (3 lives)'}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#334666] select-none dark:text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={blindMode}
                onChange={(e) => setBlindMode(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#003082]"
              />
              <EyeOff className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              <span>{lang === 'nl' ? 'Kaart verborgen' : 'Blind mode'}</span>
            </label>
            <span className="font-mono-tabular hidden text-[#64748B] sm:inline dark:text-[#94A3B8]">
              {matchingPracticeCount.toLocaleString('nl-NL')}{' '}
              {lang === 'nl' ? 'ritten' : 'routes'}
            </span>
          </div>
        </div>
      )}

      {/* Authentic NS Blue Departure Board Route Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-[#003082] text-white dark:border-[#1E3A5F]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 px-5 py-3 text-xs text-white/80 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span>{activeModeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-[#FFC917]">
              {totalFixedRounds !== null
                ? `${t.roundOf} ${roundIdx + 1} / ${totalFixedRounds}`
                : `${t.roundOf} ${roundIdx + 1}`}
            </span>
            {blindMode && (
              <>
                <span aria-hidden="true">·</span>
                <span>{lang === 'nl' ? 'Moeilijke modus' : 'Blind mode'}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            {survivalMode && (
              <div
                className="flex items-center gap-1"
                aria-label={`${livesRemaining} / ${SURVIVAL_MAX_LIVES} lives`}
                title={`±${SURVIVAL_MARGIN_MINUTES} min`}
              >
                {Array.from({ length: SURVIVAL_MAX_LIVES }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 transition-all ${
                      i < livesRemaining
                        ? 'fill-[#F87171] text-[#F87171]'
                        : 'fill-transparent text-white/30'
                    }`}
                  />
                ))}
              </div>
            )}

            {!singleRoundMode && (
              <span className="font-mono-tabular font-semibold text-white">
                Score: {runningTotal.toLocaleString('nl-NL')} pt
              </span>
            )}
          </div>
        </div>

        {/* Station Route Title */}
        <div className="flex flex-col gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#FFC917] sm:text-3xl">
              {startName}
            </span>
            <ArrowRight className="h-6 w-6 shrink-0 text-white/75" aria-hidden="true" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {endName}
            </span>
          </div>

          {totalFixedRounds !== null && totalFixedRounds > 1 && (
            <div className="flex items-center gap-1.5" aria-label="Round progress">
              {Array.from({ length: totalFixedRounds }).map((_, i) => {
                const done = i < scores.length && (i < roundIdx || phase !== 'guess');
                const active = i === roundIdx;
                return (
                  <span
                    key={i}
                    className={`h-2 rounded-full transition-all ${
                      active
                        ? 'w-7 bg-[#FFC917]'
                        : done
                          ? 'w-3.5 bg-white'
                          : 'w-3.5 bg-white/25'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main 2-column Play Arena */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left: Interactive PDOK Leaflet RouteMap */}
        <div className="flex flex-col rounded-2xl border border-[#DDE4EE] bg-white p-4 lg:col-span-7 dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="mb-3 flex items-center justify-between px-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" />
              {mapRevealed
                ? hasTransfer
                  ? lang === 'nl'
                    ? 'Werkelijke route inclusief overstapstation(s)'
                    : 'Actual NS route including transfer station(s)'
                  : lang === 'nl'
                    ? 'Rechtstreekse verbinding op de kaart'
                    : 'Direct connection on the map'
                : lang === 'nl'
                  ? 'Hemelsbrede ligging van vertrek- en aankomststation'
                  : 'Straight-line positions of origin & destination'}
            </span>
            <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              2.500 NS {lang === 'nl' ? 'trajecten' : 'routes'}
            </span>
          </div>
          <RouteMap
            route={route}
            allRoutes={SPOORDLE_ROUTES}
            revealed={mapRevealed}
            blindMode={blindMode}
            colorblind={colorblind}
            lang={lang}
            className="min-h-[300px] flex-1 lg:min-h-[430px]"
          />
        </div>

        {/* Right: Active Control & Result Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DDE4EE] bg-white p-6 lg:col-span-5 dark:border-[#243247] dark:bg-[#111B2E]">
          {phase === 'guess' ? (
            <div className="flex h-full flex-col justify-between">
              <TimeInput
                value={guessMinutes}
                min={1}
                max={360}
                lang={lang}
                onChange={setGuessMinutes}
                onSubmit={handleSubmitTime}
                onNudgeSound={() => playTick(soundEnabled)}
              />

              {/* Optional Hint Section (-100 pt) */}
              <div className="mt-5 border-t border-[#EFF3F8] pt-4 dark:border-[#243247]">
                {hintUsed ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D877] bg-[#FFFBEB] px-3.5 py-3 text-xs dark:border-[#92400E] dark:bg-[#2A2210]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
                    <div>
                      <p className="font-bold text-[#92400E] dark:text-[#FCD34D]">
                        Hint (-{HINT_PENALTY} pt)
                      </p>
                      <p className="mt-0.5 font-medium text-[#425470] dark:text-[#CBD5E1]">
                        {hintText}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {survivalMode
                        ? lang === 'nl'
                          ? `Blijf binnen ±${SURVIVAL_MARGIN_MINUTES} min om geen leven te verliezen.`
                          : `Stay within ±${SURVIVAL_MARGIN_MINUTES} min to keep your life.`
                        : lang === 'nl'
                          ? 'Twijfel je over het traject?'
                          : 'Unsure about train type or transfers?'}
                    </p>
                    <button
                      type="button"
                      onClick={handleUseHint}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:border-[#60A5FA] dark:hover:bg-[#1E293B]"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Hint (-{HINT_PENALTY} pt)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div>
                {/* Time Result Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl' ? 'Tijd-score' : 'Time score'}
                      {currentScoreObj?.hintUsed ? ` (incl. -${HINT_PENALTY} hint)` : ''}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-3xl font-bold text-[#003082] dark:text-[#FFC917]">
                      {currentScoreObj?.timeScore ?? 0}{' '}
                      <span className="text-base font-medium text-[#64748B] dark:text-[#94A3B8]">
                        / {MAX_TIME_SCORE}
                      </span>
                    </p>
                  </div>

                  {tier && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                        tier.tone === 'emerald'
                          ? 'text-[#15803D] dark:text-[#5EEAD4]'
                          : tier.tone === 'amber'
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {tier.tone === 'emerald' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : tier.tone === 'amber' ? (
                        <TrainFront className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <span>
                        {Math.abs(guessMinutes - route.reistijd) <= 5 ? 'Perfect!' : tier.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Survival Life Status */}
                {survivalMode && currentScoreObj && (
                  <div
                    className={`mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                      currentScoreObj.lifeLost
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#14532D] dark:bg-[#0D2A29] dark:text-[#5EEAD4]'
                    }`}
                  >
                    <span>
                      {currentScoreObj.lifeLost
                        ? livesRemaining <= 0
                          ? lang === 'nl'
                            ? `Meer dan ${SURVIVAL_MARGIN_MINUTES} min ernaast — laatste leven verloren!`
                            : `Off by >${SURVIVAL_MARGIN_MINUTES} min — last life lost!`
                          : lang === 'nl'
                            ? `Meer dan ${SURVIVAL_MARGIN_MINUTES} min ernaast — 1 leven verloren`
                            : `Off by >${SURVIVAL_MARGIN_MINUTES} min — 1 life lost`
                        : lang === 'nl'
                          ? `Binnen ±${SURVIVAL_MARGIN_MINUTES} min — leven behouden`
                          : `Within ±${SURVIVAL_MARGIN_MINUTES} min — life kept`}
                    </span>
                    <span className="font-mono-tabular">
                      {livesRemaining}/{SURVIVAL_MAX_LIVES}
                    </span>
                  </div>
                )}

                {/* Guess vs Actual Comparison */}
                <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'nl' ? 'Jouw schatting' : 'Your estimate'}
                      </p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                        {formatTime(guessMinutes, lang)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'nl' ? 'Echte NS-tijd' : 'Actual NS time'}
                      </p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#003082] dark:text-[#FFC917]">
                        {formatTime(route.reistijd, lang)}
                      </p>
                    </div>
                  </div>

                  {/* Visual Scale Bar */}
                  <div className="relative mt-4 h-2.5 w-full rounded-full bg-[#DCE4F0] dark:bg-[#1E293B]">
                    <div
                      className="absolute top-0 h-full rounded-full bg-[#003082]/25 dark:bg-[#60A5FA]/35"
                      style={{
                        left: `${Math.min(guessPct, realPct)}%`,
                        width: `${Math.max(2, Math.abs(realPct - guessPct))}%`,
                      }}
                    />
                    <div
                      title={`${lang === 'nl' ? 'Jouw schatting' : 'Your estimate'}: ${formatTime(guessMinutes, lang)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#475569] shadow-xs dark:bg-[#CBD5E1]"
                      style={{ left: `${guessPct}%` }}
                    />
                    <div
                      title={`${lang === 'nl' ? 'Echte reistijd' : 'Actual NS time'}: ${formatTime(route.reistijd, lang)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#003082] bg-[#FFC917] shadow-xs"
                      style={{ left: `${realPct}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs font-medium text-[#425470] dark:text-[#CBD5E1]">
                    {formatDiffLabel(guessMinutes, route.reistijd, lang)}
                  </p>
                </div>

                {/* Phase 2A: Transfer Bonus Question */}
                {phase === 'bonus' && hasTransfer && (
                  <TransferAutocomplete
                    stations={allStations}
                    excludeStations={[startName, endName]}
                    value={transferInput}
                    lang={lang}
                    onChange={setTransferInput}
                    onSubmit={handleSubmitBonus}
                    onSkip={handleSkipBonus}
                    transferCount={route.overstappen.length}
                  />
                )}

                {/* Phase 2B: Summary & NS TripTimeline */}
                {phase === 'summary' && (
                  <div>
                    {hasTransfer ? (
                      <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] px-4 py-3 text-sm dark:border-[#243247] dark:bg-[#0B1220]">
                        {transferFeedback === 'correct' ? (
                          <p className="font-semibold text-[#15803D] dark:text-[#5EEAD4]">
                            {lang === 'nl'
                              ? `Overstap goed geraden — +${BONUS_SCORE} bonuspunten!`
                              : `Transfer guessed right — +${BONUS_SCORE} bonus pts!`}
                          </p>
                        ) : transferFeedback === 'wrong' ? (
                          <div>
                            <p className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                              {lang === 'nl'
                                ? 'Niet het juiste overstapstation.'
                                : 'Not the right transfer station.'}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A] dark:text-[#94A3B8]">
                              {lang === 'nl' ? 'Overstap in: ' : 'Transfer at: '}
                              <strong className="text-[#0F1B33] dark:text-white">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-semibold text-[#4B5D7A] dark:text-[#CBD5E1]">
                              {lang === 'nl'
                                ? 'Overstap-bonus overgeslagen.'
                                : 'Transfer bonus skipped.'}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A] dark:text-[#94A3B8]">
                              {lang === 'nl' ? 'Overstap in: ' : 'Transfer at: '}
                              <strong className="text-[#0F1B33] dark:text-white">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 text-sm font-semibold text-[#15803D] dark:text-[#5EEAD4]">
                        {lang === 'nl'
                          ? 'Rechtstreekse verbinding — geen overstap nodig.'
                          : 'Direct connection — no transfer needed.'}
                      </p>
                    )}

                    <TripTimeline route={route} lang={lang} />

                    <div className="mt-4 rounded-xl border border-[#DCE4F0] bg-[#F8FAFC] p-3.5 dark:border-[#243247] dark:bg-[#0B1220]">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#003082] dark:text-[#93C5FD]">
                        <Lightbulb className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                        <span>{lang === 'nl' ? 'Wist je dat?' : 'Did you know?'}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#425470] dark:text-[#CBD5E1]">
                        {getSpoordleRouteFact(route, lang)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {phase === 'summary' && !singleRoundMode && (
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 py-3.5 text-base font-bold text-white transition-all hover:bg-[#002363] active:scale-[0.99] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                >
                  <span>
                    {isSurvivalGameOver
                      ? lang === 'nl'
                        ? 'Bekijk eindscore (Game over)'
                        : 'View final score (Game over)'
                      : isFinalFixedRound
                        ? lang === 'nl'
                          ? 'Bekijk eindscore'
                          : 'View final score'
                        : lang === 'nl'
                          ? 'Volgende traject'
                          : 'Next route'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (singleRoundMode) {
    return playArena;
  }

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
      {spoordleSubNav}

      {/* Gauntlet Compact Sub-Header (when spoordleSubNav is hidden during Gauntlet) */}
      {gauntletProgress && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.backToHub}</span>
            </button>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#0F1B2D] dark:text-white">
                Spoor-dle
              </h1>
              <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
                {`${gauntletProgress.label ?? t.dailyGauntlet} · ${gauntletProgress.current} / ${gauntletProgress.total}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B]"
          >
            <HelpCircle className="h-4 w-4 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
            <span>{t.rules}</span>
          </button>
        </div>
      )}

      {showRules && (
        <div className="mb-5 rounded-xl border border-[#D4DCE6] bg-white p-4 text-sm leading-relaxed text-[#334155] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#CBD5E1]">
          {lang === 'nl' ? meta.rulesNl : meta.rulesEn}
        </div>
      )}

      {playArena}

      {!isFriendChallenge && (
        <GameLandingGuide
          gameId="spoordle"
          lang={lang}
          onSelectGame={sessionCtx?.onSelectGame}
        />
      )}
    </div>
  );
};
