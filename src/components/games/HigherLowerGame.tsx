import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, Flame, XCircle } from 'lucide-react';
import { formatAreaKm2, formatPopulation } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT, formatContinent } from '../../data/i18n';
import {
  HigherLowerMetric,
  RegionFilter,
  buildEmojiShareCard,
  generateHigherLowerRounds,
} from '../../engine/gameLogic';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

interface HigherLowerGameProps {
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

function formatStat(value: number, metric: HigherLowerMetric, lang: Lang): string {
  if (metric === 'population') {
    return formatPopulation(value, lang);
  }
  return formatAreaKm2(value, lang);
}

export const HigherLowerGame: React.FC<HigherLowerGameProps> = ({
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
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'higherlower')!;
  const rounds = useMemo(
    () => generateHigherLowerRounds(seed, 10, region),
    [seed, region]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [choice, setChoice] = useState<'higher' | 'lower' | null>(null);
  const [outcomes, setOutcomes] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  const current = rounds[roundIdx];
  const score = outcomes.filter(Boolean).length * 100;
  const maxScore = rounds.length * 100;

  const handleChoice = useCallback(
    (pick: 'higher' | 'lower') => {
      if (choice !== null || finished || !current) return;
      setChoice(pick);
      const isRight = pick === current.correctAnswer;
      if (isRight) {
        playSuccess(soundEnabled);
        recordCountryMastery([current.left.iso2, current.right.iso2], 'higherlower');
      } else {
        playMiss(soundEnabled);
      }

      const nextOutcomes = [...outcomes, isRight];
      setOutcomes(nextOutcomes);

      if (roundIdx === rounds.length - 1) {
        setFinished(true);
        const finalScore = nextOutcomes.filter(Boolean).length * 100;
        const emojiRow = nextOutcomes
          .map((ok) => (ok ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
          .join('');
        onComplete?.(finalScore, maxScore, [emojiRow]);
      }
    },
    [choice, finished, current, soundEnabled, outcomes, roundIdx, rounds.length, colorblind, onComplete, maxScore]
  );

  const handleNext = useCallback(() => {
    if (choice === null || finished) return;
    setRoundIdx((i) => i + 1);
    setChoice(null);
  }, [choice, finished]);

  // Keyboard support: ArrowUp / H = Higher, ArrowDown / L = Lower, Enter / Space = Next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || e.ctrlKey || e.metaKey || e.altKey) return;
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
      if (choice === null) {
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleChoice('higher');
        } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'l') {
          e.preventDefault();
          handleChoice('lower');
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choice, finished, handleChoice, handleNext]);

  const goodColor = colorblind ? '#0072B2' : '#0D9488';
  const badColor = colorblind ? '#D55E00' : '#DC2626';

  const currentStreak = useMemo(() => {
    let s = 0;
    for (let i = outcomes.length - 1; i >= 0; i--) {
      if (outcomes[i]) s += 1;
      else break;
    }
    return s;
  }, [outcomes]);

  const summary: GameResultSummary | null = finished
    ? {
        score,
        maxScore,
        headline:
          score >= 800
            ? lang === 'nl'
              ? 'Scherp Gevoel voor Schaal!'
              : 'Master of Global Scale!'
            : lang === 'nl'
              ? `${outcomes.filter(Boolean).length} van ${rounds.length} goed`
              : `${outcomes.filter(Boolean).length} of ${rounds.length} correct`,
        subline:
          lang === 'nl'
            ? `Je scoorde ${score} van ${maxScore} punten in de ${rounds.length} landenduellen.`
            : `You scored ${score} out of ${maxScore} points across ${rounds.length} nation duels.`,
        emojiPreviewRows: [
          outcomes
            .map((ok) => (ok ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
            .join(''),
        ],
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Hoger of Lager' : 'Higher or Lower',
          dateLabel: modeLabel,
          score,
          maxScore,
          rows: [
            outcomes
              .map((ok) => (ok ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
              .join(''),
          ],
          url: getGameShareUrl('higherlower'),
        }),
      }
    : null;

  if (!current) return null;

  const isCorrect = choice !== null && choice === current.correctAnswer;
  const metricLabel =
    current.metric === 'population'
      ? lang === 'nl'
        ? 'Inwoneraantal'
        : 'Population'
      : lang === 'nl'
        ? 'Oppervlakte'
        : 'Land Area';
  const ratioText = (() => {
    if (current.leftValue <= 0 || current.rightValue <= 0) return '';
    const larger = Math.max(current.leftValue, current.rightValue);
    const smaller = Math.min(current.leftValue, current.rightValue);
    const ratio = larger / smaller;
    const locale = lang === 'nl' ? 'nl-NL' : 'en-US';
    const formatted =
      ratio >= 10
        ? Math.round(ratio).toLocaleString(locale)
        : ratio.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    if (current.rightValue >= current.leftValue) {
      return lang === 'nl' ? `${formatted}× groter` : `${formatted}× larger`;
    }
    return lang === 'nl' ? `${formatted}× kleiner` : `${formatted}× smaller`;
  })();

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
      <div className="space-y-5">
        {/* Top Progress & Score Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243247] dark:bg-[#111B2E]">
          <div>
            <div className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
              <span className="font-semibold text-[#003082] dark:text-[#93C5FD]">{metricLabel}</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {rounds.map((_, idx) => {
                const res = outcomes[idx];
                return (
                  <span
                    key={idx}
                    className={`h-2 w-6 rounded-full transition-colors ${
                      res === undefined
                        ? idx === roundIdx
                          ? 'bg-[#003082] dark:bg-[#60A5FA]'
                          : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        : res
                          ? colorblind
                            ? 'bg-[#0072B2]'
                            : 'bg-[#0D9488]'
                          : colorblind
                            ? 'bg-[#D55E00]'
                            : 'bg-[#DC2626]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {currentStreak >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-2.5 py-1 font-mono text-xs font-bold text-[#B45309] dark:bg-[#451A03]/60 dark:text-[#FBBF24]">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {currentStreak}
              </span>
            )}
            <div className="text-right">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
              <div className="font-mono text-xl font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {score} <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">/ {maxScore}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Two Side-by-Side Nation Comparison Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Reference Nation (Left) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-6 dark:border-[#243247] dark:bg-[#111B2E]">
            <div>
              <div className="mb-4 flex items-center justify-between text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                <span>{lang === 'nl' ? 'Referentieland' : 'Reference Nation'}</span>
                <span>{formatContinent(current.left.continent, lang)}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCE3EC] dark:border-[#243247]">
                  <SvgFlag iso2={current.left.iso2} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl' ? current.left.nameNl : current.left.nameEn}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? current.left.capitalNl : current.left.capitalEn}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-5 text-center dark:border-[#243247] dark:bg-[#0B1220]">
              <div className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">{metricLabel}</div>
              <div className="mt-1 font-mono text-3xl font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {formatStat(current.leftValue, current.metric, lang)}
              </div>
            </div>
          </div>

          {/* Challenger Nation (Right) */}
          <div
            className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-6 transition-colors dark:border-[#243247] dark:bg-[#111B2E]"
            style={
              choice !== null
                ? { borderColor: isCorrect ? goodColor : badColor }
                : undefined
            }
          >
            <div>
              <div className="mb-4 flex items-center justify-between text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                <span>{lang === 'nl' ? 'Uitdager' : 'Challenger'}</span>
                <span>{formatContinent(current.right.continent, lang)}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCE3EC] dark:border-[#243247]">
                  <SvgFlag iso2={current.right.iso2} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl' ? current.right.nameNl : current.right.nameEn}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? current.right.capitalNl : current.right.capitalEn}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              {choice === null ? (
                <div className="space-y-3">
                  <p className="text-center text-xs font-medium text-[#526075] dark:text-[#CBD5E1]">
                    {lang === 'nl'
                      ? `Heeft ${current.right.nameNl} een hogere of lagere ${metricLabel.toLowerCase()}?`
                      : `Is ${current.right.nameEn}'s ${metricLabel.toLowerCase()} higher or lower?`}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleChoice('higher')}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 text-sm font-bold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <ArrowUp className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
                      <span>{lang === 'nl' ? 'Hoger' : 'Higher'}</span>
                      <kbd className="hidden rounded border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/80 sm:inline">
                        ↑
                      </kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChoice('lower')}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#003082] bg-white px-4 text-sm font-bold text-[#003082] transition-colors hover:bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      <span>{lang === 'nl' ? 'Lager' : 'Lower'}</span>
                      <kbd className="hidden rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#94A3B8] sm:inline">
                        ↓
                      </kbd>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-4 text-center ${
                      isCorrect
                        ? 'bg-[#F2FBF7] dark:bg-[#0D2A29]'
                        : 'bg-[#FEF2F2] dark:bg-[#2A1215]'
                    }`}
                    style={{ borderColor: isCorrect ? goodColor : badColor }}
                  >
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4" style={{ color: goodColor }} />
                      ) : (
                        <XCircle className="h-4 w-4" style={{ color: badColor }} />
                      )}
                      <span style={{ color: isCorrect ? goodColor : badColor }}>
                        {isCorrect
                          ? lang === 'nl'
                            ? 'Goed! +100 pt'
                            : 'Correct! +100 pts'
                          : lang === 'nl'
                            ? 'Helaas, niet goed'
                            : 'Not quite'}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-3xl font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                      {formatStat(current.rightValue, current.metric, lang)}
                    </div>
                    {ratioText && (
                      <div className="mt-1 text-xs font-medium text-[#526075] dark:text-[#CBD5E1]">
                        {ratioText}{' '}
                        {lang === 'nl'
                          ? `dan ${current.left.nameNl}`
                          : `than ${current.left.nameEn}`}
                      </div>
                    )}
                  </div>

                  {!finished && (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                    >
                      <span>{t.nextRound}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </GameShell>
  );
};
