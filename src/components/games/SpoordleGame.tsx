import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  EyeOff,
  Flame,
  Heart,
  HelpCircle,
  Lightbulb,
  MapPin,
  RotateCcw,
  Share2,
  TrainFront,
  XCircle,
} from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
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
  formatTime,
  generateSpoordleRoutes,
  getAllStations,
  getMaxScoreForRoutes,
  getPerformanceRank,
  getRouteHintText,
  getScoreTier,
} from '../../engine/spoordleLogic';
import { playMiss, playSuccess, playTick } from '../../utils/sound';
import { RouteMap } from './spoordle/RouteMap';
import { TimeInput } from './spoordle/TimeInput';
import { TransferAutocomplete } from './spoordle/TransferAutocomplete';
import { TripTimeline } from './spoordle/TripTimeline';

interface SpoordleGameProps {
  seed: string;
  modeLabel: string;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  onBack: () => void;
  onComplete?: (score: number, maxScore: number, emojiRows: string[]) => void;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
  // Optional practice mode flag & multiplayer single-round mode
  isPracticeMode?: boolean;
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: {
    guessedMinutes: number;
    transferStationId: string | null;
    transferBonus: number;
    score: number;
  }) => void;
}

export const SpoordleGame: React.FC<SpoordleGameProps> = ({
  seed,
  modeLabel,
  lang,
  colorblind,
  soundEnabled,
  onBack,
  onComplete,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
  isPracticeMode = false,
  singleRoundMode = false,
  onMultiplayerSubmit,
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'spoordle')!;
  const allStations = useMemo(() => getAllStations(SPOORDLE_ROUTES), []);

  // Practice sub-modes ported from original Spoor-dle (filters, blind mode, survival)
  const [practiceFilter, setPracticeFilter] = useState<PracticeFilter>('all');
  const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>('all');
  const [blindMode, setBlindMode] = useState(false);
  const [survivalMode, setSurvivalMode] = useState(false);
  const [practiceCounter, setPracticeCounter] = useState(0);

  const initialRoutes = useMemo(() => {
    if (singleRoundMode) {
      return generateSpoordleRoutes(seed, 1, SPOORDLE_ROUTES);
    }
    if (isPracticeMode && survivalMode) {
      return generateSpoordleRoutes(`${seed}-surv-${practiceCounter}`, 1, SPOORDLE_ROUTES);
    }
    if (isPracticeMode) {
      const pool = filterPracticeRoutes(SPOORDLE_ROUTES, practiceFilter, practiceDifficulty);
      const effectivePool = pool.length > 0 ? pool : SPOORDLE_ROUTES;
      return generateSpoordleRoutes(
        `${seed}-p-${practiceFilter}-${practiceDifficulty}-${practiceCounter}`,
        DAILY_ROUNDS,
        effectivePool
      );
    }
    return generateSpoordleRoutes(seed, DAILY_ROUNDS, SPOORDLE_ROUTES);
  }, [seed, singleRoundMode, isPracticeMode, survivalMode, practiceFilter, practiceDifficulty, practiceCounter]);

  const [routes, setRoutes] = useState<RouteItem[]>(initialRoutes);
  const [roundIdx, setRoundIdx] = useState(0);
  const [scores, setScores] = useState<SpoordleRoundScore[]>([]);
  const [guessMinutes, setGuessMinutes] = useState(60);
  const [phase, setPhase] = useState<'guess' | 'bonus' | 'summary'>('guess');
  const [hintUsed, setHintUsed] = useState(false);
  const [livesRemaining, setLivesRemaining] = useState(SURVIVAL_MAX_LIVES);
  const [transferInput, setTransferInput] = useState('');
  const [transferFeedback, setTransferFeedback] = useState<'correct' | 'wrong' | 'skipped' | null>(null);
  const [finished, setFinished] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // Reset session when seed or practice filters change
  useEffect(() => {
    setRoutes(initialRoutes);
    setRoundIdx(0);
    setScores([]);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setLivesRemaining(SURVIVAL_MAX_LIVES);
    setTransferInput('');
    setTransferFeedback(null);
    setFinished(false);
    setExpandedRow(null);
  }, [initialRoutes]);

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

    setScores((prev) => {
      const next = [...prev];
      next[roundIdx] = roundEntry;
      return next;
    });

    if (isPerfect || timeScore >= 650) {
      playSuccess(soundEnabled);
    } else {
      playMiss(soundEnabled);
    }

    if (hasTransfer) {
      setPhase('bonus');
    } else {
      setPhase('summary');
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
      setScores((prev) => {
        const next = [...prev];
        next[roundIdx] = updatedEntry;
        return next;
      });
    }

    setPhase('summary');
    if (updatedEntry) {
      finalizeSingleRoundMultiplayer(updatedEntry, cleanStationName(raw));
    }
  };

  const handleSkipBonus = () => {
    if (phase !== 'bonus') return;
    setTransferFeedback('skipped');
    setPhase('summary');
    const existing = scores[roundIdx];
    if (existing) {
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
      onComplete?.(total, maxTotal, emojiRows);
    },
    [lang, onComplete, soundEnabled]
  );

  const handleNextRound = useCallback(() => {
    if (singleRoundMode) return;

    if (survivalMode) {
      if (livesRemaining <= 0) {
        completeSession(scores, routes);
        return;
      }
      const nextList = generateSpoordleRoutes(
        `${seed}-surv-${practiceCounter}-r${roundIdx + 1}-${Date.now()}`,
        1,
        SPOORDLE_ROUTES
      );
      const nextRoute = nextList[0];
      setRoutes((prev) => [...prev, nextRoute]);
      setRoundIdx((i) => i + 1);
      setGuessMinutes(60);
      setPhase('guess');
      setHintUsed(false);
      setTransferInput('');
      setTransferFeedback(null);
      return;
    }

    if (roundIdx + 1 >= routes.length) {
      completeSession(scores, routes);
      return;
    }

    setRoundIdx((i) => i + 1);
    setGuessMinutes(60);
    setPhase('guess');
    setHintUsed(false);
    setTransferInput('');
    setTransferFeedback(null);
  }, [
    completeSession,
    livesRemaining,
    practiceCounter,
    roundIdx,
    routes,
    scores,
    seed,
    singleRoundMode,
    survivalMode,
  ]);

  // Enter shortcut to advance when in summary phase (authentic original Spoor-dle shortcut)
  useEffect(() => {
    if (phase !== 'summary' || finished || singleRoundMode) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, finished, singleRoundMode, handleNextRound]);

  const tier = currentScoreObj ? getScoreTier(currentScoreObj.timeScore, lang) : null;
  const hintText = getRouteHintText(route, lang);

  // Comparison bar positions for Phase 2 (from original GameView)
  const maxBarScale = Math.max(route.reistijd, guessMinutes, 60) * 1.15;
  const guessPct = Math.min(98, Math.max(2, (guessMinutes / maxBarScale) * 100));
  const realPct = Math.min(98, Math.max(2, (route.reistijd / maxBarScale) * 100));

  const matchingPracticeCount = useMemo(
    () => filterPracticeRoutes(SPOORDLE_ROUTES, practiceFilter, practiceDifficulty).length,
    [practiceFilter, practiceDifficulty]
  );

  // -------------------------------------------------------------------------
  // AUTHENTIC ORIGINAL SPOOR-DLE ENDVIEW (EXPANDABLE ROUTE MAP & TIMELINE)
  // -------------------------------------------------------------------------
  if (finished && !singleRoundMode) {
    const totalScore = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
    const maxTotalScore = getMaxScoreForRoutes(routes) || scores.length * MAX_TIME_SCORE;
    const pct = maxTotalScore > 0 ? Math.min(100, Math.round((totalScore / maxTotalScore) * 100)) : 0;
    const rank = getPerformanceRank(pct, lang);
    const shareText = buildSpoordleShareText({
      modeLabel: survivalMode ? 'Survival' : modeLabel,
      scores,
      maxScore: maxTotalScore,
      lang,
    });

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // ignore
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    };

    return (
      <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backToHub}</span>
          </button>
          {gauntletProgress && (
            <span className="font-mono text-xs font-semibold text-[#003082] tabular-nums">
              {t.dailyGauntlet} · {gauntletProgress.current} / {gauntletProgress.total}
            </span>
          )}
        </div>

        <div className="mx-auto max-w-3xl space-y-6">
          <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-white shadow-xs">
            {/* NS Blue Score Banner */}
            <div className="bg-[#003082] px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-medium text-white/75">
                {survivalMode
                  ? lang === 'nl'
                    ? `Survival (Blijf op het spoor) · ${scores.length} ${scores.length === 1 ? 'rit' : 'ritten'} overleefd`
                    : `Survival Mode · ${scores.length} ${scores.length === 1 ? 'route' : 'routes'} survived`
                  : `Spoor-dle · ${modeLabel} · ${scores.length} ${lang === 'nl' ? 'trajecten' : 'routes'}`}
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
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#003082]">
                  {lang === 'nl' ? 'Overzicht per traject' : 'Round-by-round breakdown'}
                </h2>
                <span className="text-xs text-[#64748B]">
                  {lang === 'nl'
                    ? 'Klik op een rit voor kaart & reisadvies'
                    : 'Click any row to inspect map & NS itinerary'}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6ECF4] text-xs font-semibold text-[#64748B]">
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
                  <tbody className="divide-y divide-[#EFF3F8]">
                    {scores.map((s, idx) => {
                      const playedRoute = routes[idx];
                      const rowTier = getScoreTier(s.timeScore, lang);
                      const roundTotal = s.timeScore + s.bonusScore;
                      const isExpanded = expandedRow === idx;

                      return (
                        <React.Fragment key={idx}>
                          <tr
                            onClick={() => playedRoute && setExpandedRow(isExpanded ? null : idx)}
                            className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                          >
                            <td className="font-mono-tabular py-3.5 pr-3 text-xs font-semibold text-[#64748B]">
                              {idx + 1}
                            </td>
                            <td className="py-3.5 pr-3 font-semibold text-[#0F1B33]">
                              <span>
                                {s.vertrek} ➔ {s.aankomst}
                              </span>
                              {s.hintUsed && (
                                <span className="ml-1.5 text-[11px] font-medium text-[#B45309]">
                                  (hint)
                                </span>
                              )}
                            </td>
                            <td className="font-mono-tabular py-3.5 pr-3 text-xs text-[#425470]">
                              {formatTime(s.guess, lang)} / {formatTime(s.realTime, lang)}
                            </td>
                            <td className="py-3.5 pr-3 text-xs">
                              {s.bonusScore > 0 ? (
                                <span className="font-semibold text-[#15803D]">+250 pt</span>
                              ) : s.hadTransfer ? (
                                <span className="text-[#64748B]">
                                  {lang === 'nl' ? 'Gemist' : 'Missed'}
                                </span>
                              ) : (
                                <span className="text-[#94A3B8]">
                                  {lang === 'nl' ? 'Rechtstreeks' : 'Direct'}
                                </span>
                              )}
                            </td>
                            <td className="font-mono-tabular py-3.5 text-right font-bold whitespace-nowrap text-[#003082]">
                              <span className="mr-1.5" aria-hidden="true">
                                {rowTier.emoji}
                              </span>
                              {roundTotal} pt
                            </td>
                            <td className="py-3.5 pl-2 text-right text-[#64748B]">
                              {isExpanded ? (
                                <ChevronUp className="inline h-4 w-4" />
                              ) : (
                                <ChevronDown className="inline h-4 w-4" />
                              )}
                            </td>
                          </tr>

                          {isExpanded && playedRoute && (
                            <tr>
                              <td colSpan={6} className="bg-[#F8FAFC] p-4">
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
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECF4] pt-6">
                {statsSummary && statsSummary.played > 0 ? (
                  <div className="text-xs text-[#64748B]">
                    {lang === 'nl' ? 'Beste dagscore:' : 'Best daily score:'}{' '}
                    <strong className="font-mono-tabular text-[#003082]">
                      {Math.max(statsSummary.bestScore, totalScore).toLocaleString('nl-NL')} pt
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
                    {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                    <span>
                      {copied
                        ? lang === 'nl'
                          ? 'Gekopieerd!'
                          : 'Copied!'
                        : lang === 'nl'
                          ? 'Deel resultaat'
                          : 'Share result'}
                    </span>
                  </button>

                  {onNextGauntlet && (
                    <button
                      type="button"
                      onClick={onNextGauntlet}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#002363]"
                    >
                      <span>{t.nextGauntlet}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  {(onPlayNewSeed || isPracticeMode) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPracticeMode) {
                          setPracticeCounter((c) => c + 1);
                        } else {
                          onPlayNewSeed?.();
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>
                        {survivalMode
                          ? lang === 'nl'
                            ? 'Opnieuw Survival'
                            : 'Play Survival Again'
                          : t.playAgain}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#002363]"
                  >
                    <span>{t.backToHub}</span>
                  </button>
                </div>
              </div>

              {/* Share Preview */}
              <div className="mt-5 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#64748B]">
                    {lang === 'nl' ? 'Voorbeeld deelbericht' : 'Shareable emoji summary'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#003082] hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{lang === 'nl' ? 'Kopieer tekst' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="font-mono-tabular whitespace-pre-wrap break-all text-xs leading-relaxed text-[#334666]">
                  {shareText}
                </pre>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // ACTIVE GAMEPLAY ARENA (FAITHFUL PORT OF ORIGINAL SPOOR-DLE GameView)
  // -------------------------------------------------------------------------
  const playArena = (
    <div className="space-y-5">
      {/* Practice Configurator Bar (only in Spoor-dle Practice Mode) */}
      {isPracticeMode && !singleRoundMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE4EE] bg-white px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-[#EFF3F8] p-1">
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
                    setSurvivalMode(false);
                    setPracticeFilter(opt.id);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                    !survivalMode && practiceFilter === opt.id
                      ? 'bg-white text-[#003082] shadow-xs'
                      : 'text-[#526582] hover:text-[#003082]'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap rounded-lg bg-[#EFF3F8] p-1">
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
                    setSurvivalMode(false);
                    setPracticeDifficulty(opt.id);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                    !survivalMode && practiceDifficulty === opt.id
                      ? 'bg-white text-[#003082] shadow-xs'
                      : 'text-[#526582] hover:text-[#003082]'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSurvivalMode((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                survivalMode
                  ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                  : 'border-[#DDE4EE] bg-[#F8FAFC] text-[#334666] hover:border-[#003082]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{lang === 'nl' ? 'Survival (3 levens)' : 'Survival (3 lives)'}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#334666] select-none">
              <input
                type="checkbox"
                checked={blindMode}
                onChange={(e) => setBlindMode(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#003082]"
              />
              <EyeOff className="h-3.5 w-3.5 text-[#64748B]" />
              <span>{lang === 'nl' ? 'Kaart verborgen' : 'Blind mode'}</span>
            </label>
            {!survivalMode && (
              <span className="font-mono-tabular hidden text-[#64748B] sm:inline">
                {matchingPracticeCount.toLocaleString('nl-NL')}{' '}
                {lang === 'nl' ? 'ritten' : 'routes'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Authentic NS Blue Departure Board Route Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-[#003082] text-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 px-5 py-3 text-xs text-white/80 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span>
              {survivalMode
                ? lang === 'nl'
                  ? 'Survival (Blijf op het spoor)'
                  : 'Survival (Stay on Track)'
                : modeLabel}
            </span>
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
        <div className="flex flex-col rounded-2xl border border-[#DDE4EE] bg-white p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between px-1 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 text-[#003082]" />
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
            <span className="font-mono-tabular text-[11px] text-[#64748B]">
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
        <div className="flex flex-col justify-between rounded-2xl border border-[#DDE4EE] bg-white p-6 lg:col-span-5">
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
              <div className="mt-5 border-t border-[#EFF3F8] pt-4">
                {hintUsed ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D877] bg-[#FFFBEB] px-3.5 py-3 text-xs">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                    <div>
                      <p className="font-bold text-[#92400E]">Hint (-{HINT_PENALTY} pt)</p>
                      <p className="mt-0.5 font-medium text-[#425470]">{hintText}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#64748B]">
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
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA]"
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
                    <p className="text-xs font-semibold text-[#64748B]">
                      {lang === 'nl' ? 'Tijd-score' : 'Time score'}
                      {currentScoreObj?.hintUsed ? ` (incl. -${HINT_PENALTY} hint)` : ''}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-3xl font-bold text-[#003082]">
                      {currentScoreObj?.timeScore ?? 0}{' '}
                      <span className="text-base font-medium text-[#64748B]">
                        / {MAX_TIME_SCORE}
                      </span>
                    </p>
                  </div>

                  {tier && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                        tier.tone === 'emerald'
                          ? 'text-[#15803D]'
                          : tier.tone === 'amber'
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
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
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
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
                <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {lang === 'nl' ? 'Jouw schatting' : 'Your estimate'}
                      </p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#1E293B]">
                        {formatTime(guessMinutes, lang)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {lang === 'nl' ? 'Echte NS-tijd' : 'Actual NS time'}
                      </p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#003082]">
                        {formatTime(route.reistijd, lang)}
                      </p>
                    </div>
                  </div>

                  {/* Visual Scale Bar */}
                  <div className="relative mt-4 h-2.5 w-full rounded-full bg-[#DCE4F0]">
                    <div
                      className="absolute top-0 h-full rounded-full bg-[#003082]/25"
                      style={{
                        left: `${Math.min(guessPct, realPct)}%`,
                        width: `${Math.max(2, Math.abs(realPct - guessPct))}%`,
                      }}
                    />
                    <div
                      title={`${lang === 'nl' ? 'Jouw schatting' : 'Your estimate'}: ${formatTime(guessMinutes, lang)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#475569] shadow-xs"
                      style={{ left: `${guessPct}%` }}
                    />
                    <div
                      title={`${lang === 'nl' ? 'Echte reistijd' : 'Actual NS time'}: ${formatTime(route.reistijd, lang)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#003082] bg-[#FFC917] shadow-xs"
                      style={{ left: `${realPct}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs font-medium text-[#425470]">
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
                      <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] px-4 py-3 text-sm">
                        {transferFeedback === 'correct' ? (
                          <p className="font-semibold text-[#15803D]">
                            {lang === 'nl'
                              ? `Overstap goed geraden — +${BONUS_SCORE} bonuspunten!`
                              : `Transfer guessed right — +${BONUS_SCORE} bonus pts!`}
                          </p>
                        ) : transferFeedback === 'wrong' ? (
                          <div>
                            <p className="font-semibold text-[#B91C1C]">
                              {lang === 'nl'
                                ? 'Niet het juiste overstapstation.'
                                : 'Not the right transfer station.'}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A]">
                              {lang === 'nl' ? 'Overstap in: ' : 'Transfer at: '}
                              <strong className="text-[#0F1B33]">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-semibold text-[#4B5D7A]">
                              {lang === 'nl'
                                ? 'Overstap-bonus overgeslagen.'
                                : 'Transfer bonus skipped.'}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A]">
                              {lang === 'nl' ? 'Overstap in: ' : 'Transfer at: '}
                              <strong className="text-[#0F1B33]">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 text-sm font-semibold text-[#15803D]">
                        {lang === 'nl'
                          ? 'Rechtstreekse verbinding — geen overstap nodig.'
                          : 'Direct connection — no transfer needed.'}
                      </p>
                    )}

                    <TripTimeline route={route} lang={lang} />
                  </div>
                )}
              </div>

              {phase === 'summary' && !singleRoundMode && (
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 py-3.5 text-base font-bold text-white transition-all hover:bg-[#002363] active:scale-[0.99]"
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
      {/* Compact Game Sub-Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backToHub}</span>
          </button>
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#0F1B2D]">
              Spoor-dle
            </h1>
            <p className="text-xs text-[#526075]">
              {gauntletProgress
                ? `${t.dailyGauntlet} · ${gauntletProgress.current} / ${gauntletProgress.total}`
                : modeLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8]"
        >
          <HelpCircle className="h-4 w-4 text-[#003082]" aria-hidden="true" />
          <span>{t.rules}</span>
        </button>
      </div>

      {showRules && (
        <div className="mb-5 rounded-xl border border-[#D4DCE6] bg-white p-4 text-sm leading-relaxed text-[#334155]">
          {lang === 'nl' ? meta.rulesNl : meta.rulesEn}
        </div>
      )}

      {playArena}
    </div>
  );
};
