import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, XCircle } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  HigherLowerMetric,
  RegionFilter,
  buildEmojiShareCard,
  generateHigherLowerRounds,
} from '../../engine/gameLogic';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';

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
  gauntletProgress?: { current: number; total: number } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

function formatStat(value: number, metric: HigherLowerMetric, lang: Lang): string {
  if (metric === 'population') {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(2)} ${lang === 'nl' ? 'mld' : 'B'}`;
    }
    return `${value.toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-US', {
      maximumFractionDigits: 1,
    })} ${lang === 'nl' ? 'mln' : 'M'}`;
  }
  return `${Math.round(value).toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-US')} km²`;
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
      if (isRight) playSuccess(soundEnabled);
      else playMiss(soundEnabled);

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
      if (finished) return;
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
            ? `Je scoorde ${score} van ${maxScore} punten in de 10 landenduellen.`
            : `You scored ${score} out of ${maxScore} points across 10 nation duels.`,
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
        }),
      }
    : null;

  const isCorrect = choice !== null && choice === current.correctAnswer;
  const metricLabel =
    current.metric === 'population'
      ? lang === 'nl'
        ? 'Inwoneraantal'
        : 'Population'
      : lang === 'nl'
        ? 'Oppervlakte'
        : 'Land Area';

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
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4">
          <div>
            <div className="text-xs font-medium text-[#526075]">
              {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
              <span className="font-semibold text-[#003082]">{metricLabel}</span>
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
                          ? 'bg-[#003082]'
                          : 'bg-[#E2E8F0]'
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
            <div className="text-right">
              <div className="text-[11px] text-[#64748B]">Score</div>
              <div className="font-mono text-xl font-bold text-[#003082] tabular-nums">
                {score} <span className="text-xs font-normal text-[#64748B]">/ {maxScore}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Two Side-by-Side Nation Comparison Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Reference Nation (Left) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-6">
            <div>
              <div className="mb-4 flex items-center justify-between text-xs font-semibold text-[#526075]">
                <span>{lang === 'nl' ? 'Referentieland' : 'Reference Nation'}</span>
                <span>{current.left.continent}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCE3EC]">
                  <SvgFlag iso2={current.left.iso2} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F1B2D]">
                    {lang === 'nl' ? current.left.nameNl : current.left.nameEn}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {lang === 'nl' ? current.left.capitalNl : current.left.capitalEn}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-5 text-center">
              <div className="text-xs font-medium text-[#526075]">{metricLabel}</div>
              <div className="mt-1 font-mono text-3xl font-bold text-[#003082] tabular-nums">
                {formatStat(current.leftValue, current.metric, lang)}
              </div>
            </div>
          </div>

          {/* Challenger Nation (Right) */}
          <div
            className="flex flex-col justify-between rounded-2xl border bg-white p-6 transition-colors"
            style={{
              borderColor:
                choice === null ? '#D4DCE6' : isCorrect ? goodColor : badColor,
            }}
          >
            <div>
              <div className="mb-4 flex items-center justify-between text-xs font-semibold text-[#526075]">
                <span>{lang === 'nl' ? 'Uitdager' : 'Challenger'}</span>
                <span>{current.right.continent}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCE3EC]">
                  <SvgFlag iso2={current.right.iso2} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F1B2D]">
                    {lang === 'nl' ? current.right.nameNl : current.right.nameEn}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {lang === 'nl' ? current.right.capitalNl : current.right.capitalEn}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              {choice === null ? (
                <div className="space-y-3">
                  <p className="text-center text-xs font-medium text-[#526075]">
                    {lang === 'nl'
                      ? `Heeft ${current.right.nameNl} een hogere of lagere ${metricLabel.toLowerCase()}?`
                      : `Is ${current.right.nameEn}'s ${metricLabel.toLowerCase()} higher or lower?`}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleChoice('higher')}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 text-sm font-bold text-white transition-colors hover:bg-[#002366]"
                    >
                      <ArrowUp className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
                      <span>{lang === 'nl' ? 'Hoger' : 'Higher'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChoice('lower')}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#003082] bg-white px-4 text-sm font-bold text-[#003082] transition-colors hover:bg-[#EEF3FA]"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      <span>{lang === 'nl' ? 'Lager' : 'Lower'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className="rounded-xl border p-4 text-center"
                    style={{
                      borderColor: isCorrect ? goodColor : badColor,
                      backgroundColor: isCorrect ? '#F2FBF7' : '#FEF2F2',
                    }}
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
                    <div className="mt-1 font-mono text-3xl font-bold text-[#0F1B2D] tabular-nums">
                      {formatStat(current.rightValue, current.metric, lang)}
                    </div>
                  </div>

                  {!finished && (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366]"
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
