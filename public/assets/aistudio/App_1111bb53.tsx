import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import {
  AppView,
  ChallengeConfig,
  GameMode,
  HistoryMap,
  PlayerMilestones,
  PracticeDifficulty,
  PracticeFilter,
  RoundScore,
  RouteItem,
  SurvivalBest,
} from './types';
import {
  BONUS_SCORE,
  calculateTimeScore,
  CHALLENGE_ROUNDS,
  cleanStationName,
  clearChallengeFromUrl,
  clearDailyProgress,
  computeAchievements,
  computeStats,
  DAILY_ROUNDS,
  filterPracticeRoutes,
  generateDailyRoutes,
  generateRandomChallengeSeed,
  generateSeededRoutes,
  getAllStations,
  getDayNumber,
  getMaxScoreForDay,
  loadDailyProgress,
  loadHistory,
  loadMilestones,
  loadSurvivalBest,
  parseChallengeFromUrl,
  saveDailyProgress,
  saveDayHistory,
  saveMilestones,
  saveSurvivalBest,
  SURVIVAL_MARGIN_MINUTES,
  SURVIVAL_MAX_LIVES,
} from './utils/gameLogic';
import { playSound } from './utils/sound';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { GameView } from './components/GameView';
import { EndView } from './components/EndView';
import { ArchiveView } from './components/ArchiveView';
import { StatsView } from './components/StatsView';

export function App() {
  const allRoutes: RouteItem[] = useMemo(() => {
    if (typeof window !== 'undefined' && Array.isArray(window.routes)) {
      return window.routes;
    }
    return [];
  }, []);

  const allStations = useMemo(() => getAllStations(allRoutes), [allRoutes]);
  const todayDayNumber = useMemo(() => getDayNumber(), []);

  // Preferences
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('spoordle_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('spoordle_sound');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('spoordle_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('spoordle_sound', String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  // Persistent history, survival record, milestones
  const [history, setHistory] = useState<HistoryMap>(() => loadHistory());
  const [survivalBest, setSurvivalBest] = useState<SurvivalBest>(() => loadSurvivalBest());
  const [milestones, setMilestones] = useState<PlayerMilestones>(() => loadMilestones());

  const stats = useMemo(() => computeStats(history, allRoutes), [history, allRoutes]);
  const achievements = useMemo(
    () => computeAchievements(history, stats, survivalBest, milestones, allRoutes),
    [history, stats, survivalBest, milestones, allRoutes]
  );

  // Navigation & Game State
  const [view, setView] = useState<AppView>('home');
  const [mode, setMode] = useState<GameMode>('daily');
  const [playingDayNumber, setPlayingDayNumber] = useState<number>(todayDayNumber);
  const [practiceFilter, setPracticeFilter] = useState<PracticeFilter>('all');
  const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>('all');
  const [blindMode, setBlindMode] = useState<boolean>(false);

  const [gameRoutes, setGameRoutes] = useState<RouteItem[]>([]);
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [scores, setScores] = useState<RoundScore[]>([]);
  const [guessMinutes, setGuessMinutes] = useState<number>(60);
  const [phase, setPhase] = useState<'guess' | 'bonus' | 'summary'>('guess');
  const [hintUsed, setHintUsed] = useState<boolean>(false);
  const [livesRemaining, setLivesRemaining] = useState<number>(SURVIVAL_MAX_LIVES);
  const [isNewSurvivalRecord, setIsNewSurvivalRecord] = useState<boolean>(false);
  const [challengeConfig, setChallengeConfig] = useState<ChallengeConfig | null>(null);
  const [transferInput, setTransferInput] = useState<string>('');
  const [transferFeedback, setTransferFeedback] = useState<'correct' | 'wrong' | 'skipped' | null>(
    null
  );
  const [isGameActive, setIsGameActive] = useState<boolean>(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  // Announce newly unlocked achievements automatically
  const prevUnlockedRef = useRef<Set<string>>(
    new Set(achievements.filter((a) => a.unlocked).map((a) => a.id))
  );
  useEffect(() => {
    const newlyUnlocked = achievements.filter(
      (a) => a.unlocked && !prevUnlockedRef.current.has(a.id)
    );
    if (newlyUnlocked.length > 0) {
      newlyUnlocked.forEach((a) => prevUnlockedRef.current.add(a.id));
      showToast(`Medaille behaald: ${newlyUnlocked[0].title}!`);
    }
  }, [achievements, showToast]);

  // Dynamic SPA SEO metadata sync (title, canonical URL, og:url)
  useEffect(() => {
    const baseTitle = 'Spoor-dle – Raad de Nederlandse Treinreistijd (Dagelijks)';
    if (view === 'archive') {
      document.title = 'Archief – Spoor-dle Treinreistijd Spel';
    } else if (view === 'stats') {
      document.title = 'Statistieken & Medailles – Spoor-dle';
    } else if (view === 'game') {
      if (mode === 'daily') {
        document.title = `Dagelijkse Uitdaging #${playingDayNumber} – Spoor-dle`;
      } else if (mode === 'survival') {
        document.title = 'Survival (Blijf op het spoor) – Spoor-dle';
      } else if (mode === 'challenge') {
        document.title = `Vriendenuitdaging #${challengeConfig?.seed ?? ''} – Spoor-dle`;
      } else {
        document.title = 'Oefenmodus – Spoor-dle';
      }
    } else if (view === 'end') {
      document.title =
        mode === 'daily'
          ? `Resultaat Dag #${playingDayNumber} – Spoor-dle`
          : 'Eindresultaat – Spoor-dle';
    } else {
      document.title = baseTitle;
    }

    if (typeof window !== 'undefined') {
      const currentUrl = `${window.location.origin}${window.location.pathname}`;
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) canonical.href = currentUrl;
      const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (ogUrl) ogUrl.content = currentUrl;
    }
  }, [view, mode, playingDayNumber, challengeConfig?.seed]);

  // Persist mid-game daily progress whenever active daily state changes
  useEffect(() => {
    if (!isGameActive || mode !== 'daily') return;
    if (history[String(playingDayNumber)]?.length) return;
    saveDailyProgress({
      dayNumber: playingDayNumber,
      roundIndex,
      scores,
      phase,
      guessMinutes,
      hintUsed,
      transferFeedback,
    });
  }, [
    isGameActive,
    mode,
    playingDayNumber,
    roundIndex,
    scores,
    phase,
    guessMinutes,
    hintUsed,
    transferFeedback,
    history,
  ]);

  const pickRandomRoute = useCallback(
    (pool: RouteItem[], excludeLast?: RouteItem): RouteItem | null => {
      const usable = pool.length > 0 ? pool : allRoutes;
      if (!usable.length) return null;
      if (usable.length === 1) return usable[0];

      let candidate = usable[Math.floor(Math.random() * usable.length)];
      let tries = 0;
      while (
        excludeLast &&
        candidate.vertrek === excludeLast.vertrek &&
        candidate.aankomst === excludeLast.aankomst &&
        tries < 6
      ) {
        candidate = usable[Math.floor(Math.random() * usable.length)];
        tries += 1;
      }
      return candidate;
    },
    [allRoutes]
  );

  const pickPracticeRoute = useCallback(
    (
      filter: PracticeFilter,
      difficulty: PracticeDifficulty,
      excludeLast?: RouteItem
    ): RouteItem | null => {
      const pool = filterPracticeRoutes(allRoutes, filter, difficulty);
      return pickRandomRoute(pool, excludeLast);
    },
    [allRoutes, pickRandomRoute]
  );

  const startDaily = useCallback(
    (specificDay?: number) => {
      if (!allRoutes.length) {
        showToast('Routedatabase kon niet worden geladen.');
        return;
      }
      clearChallengeFromUrl();
      const targetDay = specificDay ?? todayDayNumber;
      const saved = history[String(targetDay)];
      const dayRoutes = generateDailyRoutes(targetDay, allRoutes);

      setMode('daily');
      setPlayingDayNumber(targetDay);
      setChallengeConfig(null);
      setGameRoutes(dayRoutes);

      if (saved && saved.length > 0) {
        setScores(saved);
        setIsGameActive(false);
        setView('end');
        return;
      }

      // Check for saved mid-game progress for this day
      const inProgress = loadDailyProgress(targetDay);
      if (inProgress && inProgress.roundIndex < dayRoutes.length) {
        setRoundIndex(inProgress.roundIndex);
        setScores(inProgress.scores);
        setGuessMinutes(inProgress.guessMinutes || 60);
        setPhase(inProgress.phase);
        setHintUsed(Boolean(inProgress.hintUsed));
        setTransferInput('');
        setTransferFeedback(inProgress.transferFeedback ?? null);
        setIsGameActive(true);
        setView('game');
        return;
      }

      setRoundIndex(0);
      setScores([]);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      setIsGameActive(true);
      setView('game');
    },
    [allRoutes, history, showToast, todayDayNumber]
  );

  const startPractice = useCallback(() => {
    if (!allRoutes.length) {
      showToast('Routedatabase kon niet worden geladen.');
      return;
    }
    clearChallengeFromUrl();
    const firstRoute = pickPracticeRoute(practiceFilter, practiceDifficulty);
    if (!firstRoute) return;

    setMode('practice');
    setPlayingDayNumber(todayDayNumber);
    setChallengeConfig(null);
    setGameRoutes([firstRoute]);
    setRoundIndex(0);
    setScores([]);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
    setIsGameActive(true);
    setView('game');
  }, [
    allRoutes.length,
    pickPracticeRoute,
    practiceDifficulty,
    practiceFilter,
    showToast,
    todayDayNumber,
  ]);

  const startSurvival = useCallback(() => {
    if (!allRoutes.length) {
      showToast('Routedatabase kon niet worden geladen.');
      return;
    }
    clearChallengeFromUrl();
    const firstRoute = pickRandomRoute(allRoutes);
    if (!firstRoute) return;

    setMode('survival');
    setPlayingDayNumber(todayDayNumber);
    setChallengeConfig(null);
    setLivesRemaining(SURVIVAL_MAX_LIVES);
    setIsNewSurvivalRecord(false);
    setGameRoutes([firstRoute]);
    setRoundIndex(0);
    setScores([]);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
    setIsGameActive(true);
    setView('game');
  }, [allRoutes, pickRandomRoute, showToast, todayDayNumber]);

  const startChallenge = useCallback(
    (incoming?: ChallengeConfig) => {
      if (!allRoutes.length) {
        showToast('Routedatabase kon niet worden geladen.');
        return;
      }
      const config: ChallengeConfig = incoming ?? { seed: generateRandomChallengeSeed() };
      const seededRoutes = generateSeededRoutes(config.seed, CHALLENGE_ROUNDS, allRoutes);
      if (!seededRoutes.length) return;

      setMode('challenge');
      setPlayingDayNumber(todayDayNumber);
      setChallengeConfig(config);
      setGameRoutes(seededRoutes);
      setRoundIndex(0);
      setScores([]);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      setIsGameActive(true);
      setView('game');
    },
    [allRoutes, showToast, todayDayNumber]
  );

  // Auto-open shared Friend Challenge URL (?uitdaging=SEED&score=XXXX) on initial load
  const initializedUrlRef = useRef(false);
  useEffect(() => {
    if (initializedUrlRef.current || !allRoutes.length) return;
    initializedUrlRef.current = true;
    const fromUrl = parseChallengeFromUrl();
    if (fromUrl) {
      startChallenge(fromUrl);
      if (fromUrl.targetScore !== undefined) {
        showToast(
          `Vriendenuitdaging geladen — versla ${fromUrl.targetScore.toLocaleString('nl-NL')} pt!`
        );
      } else {
        showToast(`Vriendenuitdaging #${fromUrl.seed} geladen!`);
      }
    }
  }, [allRoutes.length, showToast, startChallenge]);

  const activeRoute = gameRoutes[roundIndex] || null;

  const handleUseHint = useCallback(() => {
    if (phase !== 'guess' || hintUsed) return;
    setHintUsed(true);
    playSound('tick', soundEnabled);
  }, [hintUsed, phase, soundEnabled]);

  const handleSubmitTime = useCallback(() => {
    if (!activeRoute || phase !== 'guess') return;

    const { timeScore, diff, isPerfect } = calculateTimeScore(
      guessMinutes,
      activeRoute.reistijd,
      hintUsed
    );
    const hasTransfer = activeRoute.overstappen && activeRoute.overstappen.length > 0;
    const lifeLost = mode === 'survival' && diff > SURVIVAL_MARGIN_MINUTES;

    if (lifeLost) {
      setLivesRemaining((prev) => Math.max(0, prev - 1));
    }

    const roundEntry: RoundScore = {
      timeScore,
      bonusScore: 0,
      guess: guessMinutes,
      realTime: activeRoute.reistijd,
      vertrek: cleanStationName(activeRoute.vertrek),
      aankomst: cleanStationName(activeRoute.aankomst),
      hadTransfer: hasTransfer,
      transferCorrect: false,
      hintUsed,
      lifeLost,
    };

    setScores((prev) => {
      const next = [...prev];
      next[roundIndex] = roundEntry;
      return next;
    });

    // Update milestones (exact guesses & hot streak >= 800)
    setMilestones((prev) => {
      const nextHot = timeScore >= 800 ? prev.currentHotStreak + 1 : 0;
      return saveMilestones({
        ...prev,
        exactGuesses: prev.exactGuesses + (diff === 0 ? 1 : 0),
        currentHotStreak: nextHot,
        maxHotStreak: Math.max(prev.maxHotStreak, nextHot),
      });
    });

    if (isPerfect) {
      playSound('perfect', soundEnabled);
    } else if (timeScore >= 400) {
      playSound('good', soundEnabled);
    } else {
      playSound('miss', soundEnabled);
    }

    if (hasTransfer) {
      setPhase('bonus');
    } else {
      setPhase('summary');
    }
  }, [activeRoute, guessMinutes, hintUsed, mode, phase, roundIndex, soundEnabled]);

  const handleSubmitBonus = useCallback(() => {
    if (!activeRoute || phase !== 'bonus') return;
    const guess = transferInput.trim().toLowerCase();
    if (!guess) return;

    const validTransfers = activeRoute.overstappen.map((s) => cleanStationName(s).toLowerCase());
    const isCorrect = validTransfers.includes(guess);

    if (isCorrect) {
      playSound('bonus', soundEnabled);
      setScores((prev) => {
        const next = [...prev];
        if (next[roundIndex]) {
          next[roundIndex] = {
            ...next[roundIndex],
            bonusScore: BONUS_SCORE,
            transferCorrect: true,
          };
        }
        return next;
      });
      setMilestones((prev) =>
        saveMilestones({
          ...prev,
          totalTransfersHit: prev.totalTransfersHit + 1,
        })
      );
      setTransferFeedback('correct');
    } else {
      playSound('miss', soundEnabled);
      setTransferFeedback('wrong');
    }

    setPhase('summary');
  }, [activeRoute, phase, roundIndex, soundEnabled, transferInput]);

  const handleSkipBonus = useCallback(() => {
    if (phase !== 'bonus') return;
    setTransferFeedback('skipped');
    setPhase('summary');
  }, [phase]);

  const handleNextRound = useCallback(() => {
    if (mode === 'daily') {
      if (roundIndex + 1 >= DAILY_ROUNDS) {
        const updated = saveDayHistory(playingDayNumber, scores);
        clearDailyProgress(playingDayNumber);
        setHistory(updated);
        setIsGameActive(false);
        setView('end');
        playSound('complete', soundEnabled);
        return;
      }
      setRoundIndex((i) => i + 1);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      return;
    }

    if (mode === 'challenge') {
      if (roundIndex + 1 >= CHALLENGE_ROUNDS) {
        setMilestones((prev) =>
          saveMilestones({
            ...prev,
            challengesCompleted: prev.challengesCompleted + 1,
          })
        );
        setIsGameActive(false);
        setView('end');
        playSound('complete', soundEnabled);
        return;
      }
      setRoundIndex((i) => i + 1);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      return;
    }

    if (mode === 'survival') {
      if (livesRemaining <= 0) {
        const total = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
        const rounds = scores.length;
        const beatRecord =
          rounds > survivalBest.bestRounds ||
          (rounds === survivalBest.bestRounds && total > survivalBest.bestScore);
        setIsNewSurvivalRecord(beatRecord);
        setSurvivalBest(saveSurvivalBest(total, rounds));
        setIsGameActive(false);
        setView('end');
        playSound('complete', soundEnabled);
        return;
      }
      const nextRoute = pickRandomRoute(allRoutes, activeRoute || undefined);
      if (!nextRoute) return;
      setGameRoutes((prev) => [...prev, nextRoute]);
      setRoundIndex((i) => i + 1);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      return;
    }

    // Practice mode
    const nextRoute = pickPracticeRoute(
      practiceFilter,
      practiceDifficulty,
      activeRoute || undefined
    );
    if (!nextRoute) return;
    setGameRoutes((prev) => [...prev, nextRoute]);
    setRoundIndex((i) => i + 1);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
  }, [
    activeRoute,
    allRoutes,
    livesRemaining,
    mode,
    pickPracticeRoute,
    pickRandomRoute,
    playingDayNumber,
    practiceDifficulty,
    practiceFilter,
    roundIndex,
    scores,
    soundEnabled,
    survivalBest.bestRounds,
    survivalBest.bestScore,
  ]);

  const handleFinishPractice = useCallback(() => {
    setIsGameActive(false);
    setView('end');
    playSound('complete', soundEnabled);
  }, [soundEnabled]);

  const handleShareCopy = useCallback(
    (text: string, customMsg?: string) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(() => showToast(customMsg || 'Resultaat gekopieerd naar klembord!'))
          .catch(() => showToast('Kopiëren mislukt — kopieer de tekst hieronder.'));
      } else {
        showToast('Kopieer de tekst uit het voorbeeld hieronder.');
      }
    },
    [showToast]
  );

  const todayHistory = history[String(todayDayNumber)];
  const todayPlayed = Boolean(todayHistory && todayHistory.length > 0);
  const todayScore = todayPlayed
    ? todayHistory.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0)
    : null;
  const todayMaxScore = useMemo(
    () => getMaxScoreForDay(todayDayNumber, allRoutes),
    [todayDayNumber, allRoutes]
  );

  const savedTodayProgress = !todayPlayed ? loadDailyProgress(todayDayNumber) : null;
  const hasDailyInProgress = Boolean(
    savedTodayProgress && (savedTodayProgress.scores.length > 0 || savedTodayProgress.hintUsed)
  );
  const dailyProgressRound = savedTodayProgress ? savedTodayProgress.roundIndex : null;
  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9] text-[#0F1B33] transition-colors dark:bg-[#0D1526] dark:text-[#E8EFFA]">
      <Header
        activeView={view}
        todayDayNumber={todayDayNumber}
        todayPlayed={todayPlayed}
        hasDailyInProgress={hasDailyInProgress}
        isGameActive={isGameActive}
        onNavigate={(v) => setView(v)}
        onStartDaily={() => startDaily(todayDayNumber)}
      />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {allRoutes.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#DDE4EE] bg-white p-8 text-center dark:border-[#243454] dark:bg-[#152038]">
            <h1 className="font-display text-xl font-bold text-[#003082] dark:text-white">
              Routedatabase ontbreekt
            </h1>
            <p className="mt-2 text-sm text-[#4B5D7A] dark:text-[#9BB0D1]">
              Het bestand <code className="font-mono-tabular">routes.js</code> kon niet worden
              geladen. Controleer of het bestand beschikbaar is en vernieuw de pagina.
            </p>
          </div>
        ) : (
          <>
            {view === 'home' && (
              <HomeView
                todayDayNumber={todayDayNumber}
                todayPlayed={todayPlayed}
                hasDailyInProgress={hasDailyInProgress}
                dailyProgressRound={dailyProgressRound}
                todayScore={todayScore}
                todayMaxScore={todayMaxScore}
                allRoutes={allRoutes}
                stats={stats}
                survivalBest={survivalBest}
                unlockedAchievementsCount={unlockedAchievementsCount}
                totalAchievementsCount={achievements.length}
                practiceFilter={practiceFilter}
                practiceDifficulty={practiceDifficulty}
                blindMode={blindMode}
                onPracticeFilterChange={setPracticeFilter}
                onPracticeDifficultyChange={setPracticeDifficulty}
                onBlindModeChange={setBlindMode}
                onStartDaily={() => startDaily(todayDayNumber)}
                onStartSurvival={startSurvival}
                onStartChallenge={() => startChallenge()}
                onStartPractice={startPractice}
                onOpenArchive={() => setView('archive')}
                onOpenStats={() => setView('stats')}
              />
            )}

            {view === 'game' && activeRoute && (
              <GameView
                mode={mode}
                dayNumber={playingDayNumber}
                roundIndex={roundIndex}
                route={activeRoute}
                allRoutes={allRoutes}
                allStations={allStations}
                scores={scores}
                guessMinutes={guessMinutes}
                phase={phase}
                hintUsed={hintUsed}
                livesRemaining={livesRemaining}
                challengeConfig={challengeConfig}
                transferInput={transferInput}
                transferFeedback={transferFeedback}
                blindMode={mode === 'practice' && blindMode}
                darkMode={darkMode}
                onGuessChange={setGuessMinutes}
                onUseHint={handleUseHint}
                onSubmitTime={handleSubmitTime}
                onTransferInputChange={setTransferInput}
                onSubmitBonus={handleSubmitBonus}
                onSkipBonus={handleSkipBonus}
                onNextRound={handleNextRound}
                onFinishPractice={handleFinishPractice}
                onNudgeSound={() => playSound('tick', soundEnabled)}
              />
            )}

            {view === 'end' && (
              <EndView
                mode={mode}
                dayNumber={playingDayNumber}
                todayDayNumber={todayDayNumber}
                scores={scores}
                routesPlayed={gameRoutes}
                allRoutes={allRoutes}
                challengeConfig={challengeConfig}
                survivalBest={survivalBest}
                isNewSurvivalRecord={isNewSurvivalRecord}
                darkMode={darkMode}
                onShareCopy={handleShareCopy}
                onGoHome={() => {
                  clearChallengeFromUrl();
                  setView('home');
                }}
                onOpenArchive={() => setView('archive')}
                onPlayPracticeAgain={startPractice}
                onPlaySurvivalAgain={startSurvival}
                onStartNewChallenge={() => startChallenge()}
              />
            )}

            {view === 'archive' && (
              <ArchiveView
                todayDayNumber={todayDayNumber}
                history={history}
                allRoutes={allRoutes}
                onSelectDay={(dayNum) => startDaily(dayNum)}
              />
            )}

            {view === 'stats' && (
              <StatsView
                stats={stats}
                survivalBest={survivalBest}
                achievements={achievements}
                darkMode={darkMode}
                soundEnabled={soundEnabled}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onToggleSound={() => setSoundEnabled((s) => !s)}
                onStartDaily={() => startDaily(todayDayNumber)}
              />
            )}
          </>
        )}
      </main>

      {/* Clean Quiet Footer with Quick Theme & Sound Toggles */}
      <footer className="border-t border-[#DDE4EE] bg-white/70 dark:border-[#243454] dark:bg-[#0D1526]/70">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-[#64748B] sm:px-6 dark:text-[#8CA1C4]">
          <p>Spoor-dle · Reistijden gebaseerd op reguliere NS-dienstregeling</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#003082] dark:hover:text-[#FFC917]"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundEnabled ? 'Geluid aan' : 'Geluid uit'}</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#003082] dark:hover:text-[#FFC917]"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Licht thema' : 'Donker thema'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-[#003082] px-4 py-3 text-sm font-semibold text-white shadow-lg dark:bg-[#FFC917] dark:text-[#003082]"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
