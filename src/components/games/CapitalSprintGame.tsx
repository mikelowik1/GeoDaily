import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Play, Timer } from 'lucide-react';
import { GAMES_CATALOG, Lang } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generateCapitalSprintDeck,
  scoreCapitalSprint,
} from '../../engine/gameLogic';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

interface MissedCapital {
  iso2: string;
  countryNameNl: string;
  countryNameEn: string;
  correctCapitalNl: string;
  correctCapitalEn: string;
  pickedCapitalNl: string;
  pickedCapitalEn: string;
}

interface CapitalSprintGameProps {
  seed: string;
  modeLabel: string;
  region?: RegionFilter;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  onBack: () => void;
  onComplete?: (score: number, maxScore: number, emojiRows: string[]) => void;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

const SPRINT_SECONDS = 60;
const SPRINT_DURATION_MS = SPRINT_SECONDS * 1000;
const FEEDBACK_FLASH_MS = 140;

export const CapitalSprintGame: React.FC<CapitalSprintGameProps> = ({
  seed,
  modeLabel,
  region = 'World',
  lang,
  colorblind,
  soundEnabled,
  onBack,
  onComplete,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
}) => {
  const meta = GAMES_CATALOG.find((g) => g.id === 'capitalsprint')!;
  const deck = useMemo(
    () => generateCapitalSprintDeck(seed, 197, region),
    [seed, region]
  );

  const [started, setStarted] = useState(false);
  const [remainingMs, setRemainingMs] = useState(SPRINT_DURATION_MS);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [flash, setFlash] = useState<{ iso2: string; ok: boolean } | null>(null);
  const [missed, setMissed] = useState<MissedCapital[]>([]);
  const [finished, setFinished] = useState(false);

  const deadlineRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const latestStatsRef = useRef({ correctCount: 0, answeredCount: 0, bestStreak: 0 });
  latestStatsRef.current = { correctCount, answeredCount, bestStreak };

  const finalizeSprint = useCallback(
    (finalCorrect: number, finalAnswered: number, finalBestStreak: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setFlash(null);
      setFinished(true);
      const finalScore = scoreCapitalSprint(finalCorrect, finalBestStreak);
      const accuracy = finalAnswered > 0 ? Math.round((finalCorrect / finalAnswered) * 100) : 0;
      onCompleteRef.current?.(finalScore, 1000, [
        `⚡ ${finalCorrect}/${finalAnswered} (${accuracy}%) · Streak ${finalBestStreak}`,
      ]);
    },
    []
  );

  const startSprint = useCallback(() => {
    if (started || finished) return;
    deadlineRef.current = performance.now() + SPRINT_DURATION_MS;
    setRemainingMs(SPRINT_DURATION_MS);
    setStarted(true);
  }, [started, finished]);

  // Continuous wall-clock countdown — never resets or stalls during question transitions
  useEffect(() => {
    if (!started || finished) return;
    if (deadlineRef.current === null) {
      deadlineRef.current = performance.now() + SPRINT_DURATION_MS;
    }

    const tick = () => {
      const deadline = deadlineRef.current;
      if (deadline === null) return;
      const left = Math.max(0, deadline - performance.now());
      setRemainingMs(left);
      if (left <= 0) {
        const s = latestStatsRef.current;
        finalizeSprint(s.correctCount, s.answeredCount, s.bestStreak);
      }
    };

    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [started, finished, finalizeSprint]);

  // Clean up any pending question-advance timeout on unmount
  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const currentQ = deck[index];

  const handleSelectOption = useCallback(
    (optionIso2: string) => {
      if (!started || finished || flash !== null || !currentQ) return;
      const ok = optionIso2 === currentQ.correctIso2;
      if (ok) {
        playSuccess(soundEnabled);
        recordCountryMastery(currentQ.country.iso2, 'capitalsprint');
      } else {
        playMiss(soundEnabled);
        const pickedOpt = currentQ.options.find((o) => o.iso2 === optionIso2);
        const correctOpt = currentQ.options.find((o) => o.iso2 === currentQ.correctIso2);
        if (pickedOpt && correctOpt) {
          setMissed((prev) => [
            ...prev,
            {
              iso2: currentQ.country.iso2,
              countryNameNl: currentQ.country.nameNl,
              countryNameEn: currentQ.country.nameEn,
              correctCapitalNl: correctOpt.capitalNl,
              correctCapitalEn: correctOpt.capitalEn,
              pickedCapitalNl: pickedOpt.capitalNl,
              pickedCapitalEn: pickedOpt.capitalEn,
            },
          ]);
        }
      }

      const nextCorrect = correctCount + (ok ? 1 : 0);
      const nextAnswered = answeredCount + 1;
      const nextStreak = ok ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestStreak, nextStreak);

      latestStatsRef.current = {
        correctCount: nextCorrect,
        answeredCount: nextAnswered,
        bestStreak: nextBestStreak,
      };
      setCorrectCount(nextCorrect);
      setAnsweredCount(nextAnswered);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setFlash({ iso2: optionIso2, ok });

      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (completedRef.current) return;
        setFlash(null);
        if (index + 1 >= deck.length) {
          finalizeSprint(nextCorrect, nextAnswered, nextBestStreak);
        } else {
          setIndex((i) => i + 1);
        }
      }, FEEDBACK_FLASH_MS);
    },
    [
      started,
      finished,
      flash,
      currentQ,
      soundEnabled,
      correctCount,
      answeredCount,
      streak,
      bestStreak,
      index,
      deck.length,
      finalizeSprint,
    ]
  );

  // Keyboard shortcuts: Enter/Space to start, 1–4 for rapid answers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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
      if (!started && !finished) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startSprint();
        }
        return;
      }
      if (!started || finished || !currentQ) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && currentQ.options[n - 1]) {
        e.preventDefault();
        handleSelectOption(currentQ.options[n - 1].iso2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, finished, currentQ, startSprint, handleSelectOption]);

  const secondsDisplay = (remainingMs / 1000).toFixed(1);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / SPRINT_DURATION_MS) * 100));
  const isUrgent = remainingMs <= 10_000;
  const liveScore = scoreCapitalSprint(correctCount, bestStreak);
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const summary: GameResultSummary | null = finished
    ? {
        score: liveScore,
        maxScore: 1000,
        headline:
          lang === 'nl'
            ? `${correctCount} hoofdsteden in 60s!`
            : `${correctCount} capitals in 60s!`,
        subline:
          lang === 'nl'
            ? `Nauwkeurigheid: ${accuracy}% · Langste reeks: ${bestStreak}`
            : `Accuracy: ${accuracy}% · Best streak: ${bestStreak}`,
        emojiPreviewRows: [
          `⚡ ${correctCount} / ${answeredCount} (${accuracy}%)`,
          `🔥 ${lang === 'nl' ? 'Beste reeks' : 'Best streak'}: ${bestStreak}`,
        ],
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Hoofdsteden Sprint' : 'Capital Sprint',
          dateLabel: modeLabel,
          score: liveScore,
          maxScore: 1000,
          rows: [`⚡ ${correctCount}/${answeredCount} (${accuracy}%) · 🔥 ${bestStreak}`],
          url: getGameShareUrl('capitalsprint'),
        }),
      }
    : null;

  const goodBg = colorblind
    ? 'border-[#0072B2] bg-[#EBF5FB] text-[#0072B2] dark:border-[#38BDF8] dark:bg-[#0C2540] dark:text-[#7DD3FC]'
    : 'border-[#0D9488] bg-[#ECFDF5] text-[#065F46] dark:border-[#14B8A6] dark:bg-[#0D2A29] dark:text-[#5EEAD4]';
  const badBg = colorblind
    ? 'border-[#D55E00] bg-[#FFF4ED] text-[#9A3412] dark:border-[#FB923C] dark:bg-[#3A1E0C] dark:text-[#FDBA74]'
    : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] dark:border-[#F87171] dark:bg-[#2A1215] dark:text-[#FCA5A5]';

  return (
    <GameShell
      meta={meta}
      lang={lang}
      modeLabel={modeLabel}
      onBack={onBack}
      result={summary}
      onPlayNewSeed={onPlayNewSeed}
      onNextGauntlet={onNextGauntlet}
      gauntletProgress={gauntletProgress}
      statsSummary={statsSummary}
    >
      {!started ? (
        <div className="mx-auto max-w-md rounded-2xl border border-[#D4DCE6] bg-white p-7 text-center dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
            <Timer className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3.5 font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
            {lang === 'nl' ? '60s Hoofdsteden Sprint' : '60s Capital Sprint'}
          </h2>
          <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Alle landen · klik of druk 1–4'
              : 'All countries · click or press 1–4'}
          </p>
          <button
            type="button"
            onClick={startSprint}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 text-sm font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
          >
            <Play className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Start Sprint' : 'Start Sprint'}</span>
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white dark:border-[#243247] dark:bg-[#111B2E]">
          {/* Flush Top Continuous Timer Bar */}
          <div className="h-2 w-full bg-[#E2E8F0] dark:bg-[#1E293B]">
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${
                isUrgent ? 'bg-[#DC2626]' : 'bg-[#003082] dark:bg-[#3B82F6]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Compact Single-Row HUD */}
          <div className="flex items-center justify-between border-b border-[#EDF1F6] px-5 py-3 dark:border-[#243247]">
            <div className="flex items-center gap-2 font-mono text-lg font-bold tabular-nums">
              <Timer
                className={`h-4 w-4 ${isUrgent ? 'text-[#DC2626]' : 'text-[#003082] dark:text-[#93C5FD]'}`}
                aria-hidden="true"
              />
              <span
                data-testid="sprint-timer"
                className={isUrgent ? 'text-[#DC2626]' : 'text-[#0F1B2D] dark:text-white'}
              >
                {secondsDisplay}s
              </span>
            </div>

            <div className="flex items-center gap-4 font-mono text-sm tabular-nums">
              <span className="inline-flex items-center gap-1 font-bold text-[#D97706] dark:text-[#FBBF24]">
                <Flame className="h-4 w-4" aria-hidden="true" />
                {streak}
              </span>
              <span className="font-bold text-[#003082] dark:text-[#93C5FD]">
                {correctCount}/{answeredCount}
              </span>
              <span className="font-bold text-[#0F1B2D] dark:text-white">
                {liveScore} {lang === 'nl' ? 'pt' : 'pts'}
              </span>
            </div>
          </div>

          {/* Minimal Fast Focal Card */}
          {currentQ && !finished && (
            <div className="p-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-14 w-21 overflow-hidden rounded-lg border border-[#DCE3EC] shadow-xs dark:border-[#243247]">
                  <SvgFlag iso2={currentQ.country.iso2} />
                </div>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0F1B2D] dark:text-white">
                  {lang === 'nl' ? currentQ.country.nameNl : currentQ.country.nameEn}
                </h2>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const isPicked = flash?.iso2 === opt.iso2;
                  const isCorrectOpt = flash !== null && opt.iso2 === currentQ.correctIso2;
                  let stateStyle =
                    'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:border-[#003082] hover:bg-[#F8FAFC] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#F1F5F9] dark:hover:border-[#60A5FA] dark:hover:bg-[#1E293B]';
                  if (isPicked) {
                    stateStyle = flash.ok ? goodBg : badBg;
                  } else if (isCorrectOpt) {
                    stateStyle = goodBg;
                  }

                  return (
                    <button
                      key={opt.iso2}
                      type="button"
                      disabled={finished}
                      onClick={() => handleSelectOption(opt.iso2)}
                      className={`flex h-13 items-center justify-between gap-2 rounded-xl border-2 px-4 text-left text-sm font-semibold transition-colors ${stateStyle}`}
                    >
                      <span className="truncate">
                        {lang === 'nl' ? opt.capitalNl : opt.capitalEn}
                      </span>
                      <kbd className="shrink-0 rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[11px] text-[#64748B] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#94A3B8]">
                        {idx + 1}
                      </kbd>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Post-Sprint Missed Capitals Review */}
          {finished && (
            <div className="p-5">
              {missed.length === 0 ? (
                <div className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-4 py-4 text-center text-sm font-semibold text-[#0D9488] dark:border-[#243247] dark:bg-[#0E1729] dark:text-[#5EEAD4]">
                  {answeredCount > 0
                    ? lang === 'nl'
                      ? `Foutloze sprint — alle ${correctCount} antwoorden waren direct goed!`
                      : `Flawless sprint — all ${correctCount} answers were spot on!`
                    : lang === 'nl'
                      ? 'Tijd om! Probeer een nieuwe sprint.'
                      : 'Time is up! Try another sprint.'}
                </div>
              ) : (
                <div>
                  <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? `Gemiste hoofdsteden (${missed.length})`
                      : `Missed capitals (${missed.length})`}
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {missed.map((m, i) => (
                      <div
                        key={`${m.iso2}-${i}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E7EE] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-[#243247] dark:bg-[#151F32]"
                      >
                        <span className="flex items-center gap-2 font-semibold text-[#0F1B2D] dark:text-white">
                          <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] border border-[#CBD5E1] dark:border-[#334155]">
                            <SvgFlag iso2={m.iso2} title={m.countryNameEn} />
                          </span>
                          <span>{lang === 'nl' ? m.countryNameNl : m.countryNameEn}</span>
                        </span>
                        <span className="flex items-center gap-2 font-mono">
                          <span className="line-through text-[#DC2626] dark:text-[#FCA5A5]">
                            {lang === 'nl' ? m.pickedCapitalNl : m.pickedCapitalEn}
                          </span>
                          <span className="text-[#94A3B8]">→</span>
                          <span className="font-bold text-[#0D9488] dark:text-[#5EEAD4]">
                            {lang === 'nl' ? m.correctCapitalNl : m.correctCapitalEn}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </GameShell>
  );
};
