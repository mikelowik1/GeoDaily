import React, { useMemo, useState } from 'react';
import { COUNTRIES, CountryData } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  CountryGuessFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCountryGuess,
  pickCountryForGame,
} from '../../engine/gameLogic';
import { createSeededRng, shuffleSeeded } from '../../engine/geoMath';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

interface FlagRevealGameProps {
  seed: string;
  modeLabel: string;
  region?: RegionFilter;
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  hardMode?: boolean;
  onToggleHardMode?: () => void;
  onBack: () => void;
  onComplete?: (score: number, maxScore: number, emojiRows: string[]) => void;
  onPlayNewSeed?: () => void;
  onNextGauntlet?: () => void;
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: { guessesCount: number; solved: boolean; score: number }) => void;
}

const MAX_GUESSES = 6;

type FlagAttempt =
  | { type: 'guess'; feedback: CountryGuessFeedback }
  | { type: 'skip' };

export const FlagRevealGame: React.FC<FlagRevealGameProps> = ({
  seed,
  modeLabel,
  region = 'World',
  lang,
  colorblind,
  soundEnabled,
  hardMode = false,
  onToggleHardMode,
  onBack,
  onComplete,
  onPlayNewSeed,
  onNextGauntlet,
  gauntletProgress,
  statsSummary,
  singleRoundMode = false,
  onMultiplayerSubmit,
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'flagreveal')!;

  const target = useMemo(
    () => pickCountryForGame('flagreveal', seed, region),
    [seed, region]
  );

  // Deterministic tile reveal order (0..5)
  const tileOrder = useMemo(() => {
    const rng = createSeededRng(`flagtiles:${seed}`);
    return shuffleSeeded([0, 1, 2, 3, 4, 5], rng);
  }, [seed]);

  const [attempts, setAttempts] = useState<FlagAttempt[]>([]);
  const [continentHintUsed, setContinentHintUsed] = useState(false);
  const solved = attempts.some((a) => a.type === 'guess' && a.feedback.isCorrect);
  const failed = !solved && attempts.length >= MAX_GUESSES;
  const done = solved || failed;
  const hardModeLocked = attempts.length > 0 || continentHintUsed;

  const CONTINENT_NL: Record<string, string> = {
    Europe: 'Europa',
    Asia: 'Azië',
    Africa: 'Afrika',
    'North America': 'Noord-Amerika',
    'South America': 'Zuid-Amerika',
    Oceania: 'Oceanië',
  };
  const targetContinentLabel =
    lang === 'nl' ? CONTINENT_NL[target.continent] ?? target.continent : target.continent;

  // Start with 1 tile revealed; each wrong guess or skip reveals 1 more tile; done reveals all 6
  const revealedTileSet = useMemo(() => {
    if (done) return new Set([0, 1, 2, 3, 4, 5]);
    const count = Math.min(6, 1 + attempts.length);
    return new Set(tileOrder.slice(0, count));
  }, [done, attempts.length, tileOrder]);

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.map((c) => ({
        id: c.iso2,
        label: lang === 'nl' ? c.nameNl : c.nameEn,
        secondary: c.continent,
        searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang]
  );

  const buildAttemptRow = (list: FlagAttempt[]) => {
    const hit = colorblind ? '🟦' : '🟩';
    const miss = colorblind ? '🟧' : '🟥';
    return (
      list
        .map((a) =>
          a.type === 'skip' ? '⏭️' : a.feedback.isCorrect ? hit : miss
        )
        .join('') + '⬜'.repeat(Math.max(0, MAX_GUESSES - list.length))
    );
  };

  const handleGuess = (opt: FuzzyOption<CountryData>) => {
    if (done) return;
    const fb = evaluateCountryGuess(opt.value, target);
    const next: FlagAttempt[] = [...attempts, { type: 'guess', feedback: fb }];
    setAttempts(next);

    if (fb.isCorrect) {
      playSuccess(soundEnabled);
      recordCountryMastery(target.iso2, 'flagreveal');
    } else {
      playMiss(soundEnabled);
    }

    if (fb.isCorrect || next.length >= MAX_GUESSES) {
      const penalty = continentHintUsed ? 100 : 0;
      const score = fb.isCorrect ? Math.max(200, 1000 - (next.length - 1) * 140 - penalty) : 0;
      const row = buildAttemptRow(next);
      if (singleRoundMode && onMultiplayerSubmit) {
        onMultiplayerSubmit({ guessesCount: next.length, solved: fb.isCorrect, score });
      } else {
        onComplete?.(score, 1000, [row]);
      }
    }
  };

  const handleSkipOrGiveUp = () => {
    if (done) return;
    playMiss(soundEnabled);
    const next: FlagAttempt[] = [...attempts, { type: 'skip' }];
    setAttempts(next);
    if (next.length >= MAX_GUESSES) {
      const row = buildAttemptRow(next);
      if (singleRoundMode && onMultiplayerSubmit) {
        onMultiplayerSubmit({ guessesCount: next.length, solved: false, score: 0 });
      } else {
        onComplete?.(0, 1000, [row]);
      }
    }
  };

  const finalScore = solved
    ? Math.max(200, 1000 - (attempts.length - 1) * 140 - (continentHintUsed ? 100 : 0))
    : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;
  const emojiRow = buildAttemptRow(attempts);

  const summary: GameResultSummary | null =
    done && !singleRoundMode
      ? {
          score: finalScore,
          maxScore: 1000,
          headline: solved
            ? `${targetName}!`
            : lang === 'nl'
              ? `Vlag van ${targetName}`
              : `Flag of ${targetName}`,
          subline: solved
            ? lang === 'nl'
              ? `Herkenning na ${attempts.length} van ${MAX_GUESSES} onthulde tegels.`
              : `Identified with ${attempts.length} of ${MAX_GUESSES} tiles revealed.`
            : `${target.continent} · ${lang === 'nl' ? target.capitalNl : target.capitalEn}`,
          emojiPreviewRows: [emojiRow],
          shareText: buildEmojiShareCard({
            gameName: `${lang === 'nl' ? 'Vlag Onthullen' : 'Flag Reveal'}${hardMode ? ' 🔥 Hard' : ''}`,
            dateLabel: modeLabel,
            score: finalScore,
            maxScore: 1000,
            rows: [`${emojiRow} (${solved ? attempts.length : 'X'}/${MAX_GUESSES})`],
            url: getGameShareUrl('flagreveal'),
          }),
        }
      : null;

  const body = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 6-Tile Masked Flag Canvas */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-6">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
          <span>
            {lang === 'nl' ? 'Tegels geopend' : 'Tiles revealed'}: {revealedTileSet.size} / 6
          </span>
          {done && <span className="font-semibold text-[#003082] dark:text-[#93C5FD]">{targetName}</span>}
        </div>

        <div
          className={`relative mx-auto aspect-[3/2] w-full max-w-[460px] overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#E2E8F0] shadow-xs transition-all duration-300 dark:border-[#334155] dark:bg-[#1E293B] ${
            hardMode && !done ? 'grayscale contrast-110' : ''
          }`}
        >
          <SvgFlag
            iso2={target.iso2}
            hideCode={!done}
            title={done ? targetName : lang === 'nl' ? 'Verborgen vlag' : 'Hidden mystery flag'}
          />

          {/* 3x2 animated tile mask */}
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-2">
            {[0, 1, 2, 3, 4, 5].map((tileIdx) => {
              const isOpen = revealedTileSet.has(tileIdx);
              return (
                <div
                  key={tileIdx}
                  className={`flex items-center justify-center border border-white/25 bg-[#0F1B2D] font-mono text-sm font-semibold text-white/70 transition-all duration-300 dark:border-white/15 dark:bg-[#0B1220] dark:text-[#94A3B8] ${
                    isOpen ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
                  }`}
                >
                  {tileIdx + 1}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Guess Input & Clues */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
          <span>
            {lang === 'nl' ? 'Pogingen' : 'Attempts'}: {attempts.length} / {MAX_GUESSES}
          </span>
          {!done && (
            <div className="flex flex-wrap items-center gap-2">
              {!hardMode && attempts.length >= 3 && !continentHintUsed && (
                <button
                  type="button"
                  onClick={() => setContinentHintUsed(true)}
                  className="min-h-[36px] rounded-md border border-[#F5B700]/70 bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] transition-colors hover:bg-[#FEF3C7] dark:border-[#FBBF24]/40 dark:bg-[#2A2210] dark:text-[#FCD34D]"
                >
                  {lang === 'nl' ? 'Continent-hint (-100 pt)' : 'Continent hint (-100 pts)'}
                </button>
              )}
              <button
                type="button"
                onClick={handleSkipOrGiveUp}
                className="min-h-[36px] rounded-md border border-[#D4DCE6] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#003082] hover:text-[#003082] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#CBD5E1] dark:hover:border-[#60A5FA] dark:hover:text-[#93C5FD]"
              >
                {revealedTileSet.size < 6
                  ? lang === 'nl'
                    ? 'Open volgende tegel (sla over)'
                    : 'Reveal next tile (skip)'
                  : lang === 'nl'
                    ? 'Geef op & onthul'
                    : 'Give up & reveal'}
              </button>
            </div>
          )}
        </div>

        {continentHintUsed && !done && (
          <div className="mb-3 rounded-lg border border-[#F5B700]/45 bg-[#FFFBEB] px-3 py-2 text-xs font-semibold text-[#92400E] dark:border-[#FBBF24]/35 dark:bg-[#2A2210] dark:text-[#FCD34D]">
            {lang === 'nl' ? 'Hint — Continent:' : 'Hint — Continent:'} {targetContinentLabel}
          </div>
        )}

        <FuzzySearchInput
          options={options}
          onSelect={handleGuess}
          excludeIds={
            new Set(
              attempts
                .filter((a): a is { type: 'guess'; feedback: CountryGuessFeedback } => a.type === 'guess')
                .map((a) => a.feedback.guess.iso2)
            )
          }
          disabled={done}
          placeholder={t.guessPlaceholderCountry}
          submitLabel={t.submitGuess}
          ariaLabel="Guess flag country"
        />

        <div className="mt-5 space-y-2.5">
          {Array.from({ length: MAX_GUESSES }).map((_, idx) => {
            const attempt = attempts[idx];
            if (!attempt) {
              return (
                <div
                  key={idx}
                  className="flex h-11 items-center rounded-lg border border-dashed border-[#DCE3EC] px-3.5 text-xs text-[#94A3B8] dark:border-[#243247] dark:text-[#64748B]"
                >
                  {lang === 'nl' ? `Tegel ${idx + 1}` : `Tile ${idx + 1}`}
                </div>
              );
            }
            if (attempt.type === 'skip') {
              return (
                <div
                  key={`skip-${idx}`}
                  className="flex h-11 items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3.5 text-xs text-[#64748B] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#94A3B8]"
                >
                  <span className="font-medium">
                    ⏭️ {lang === 'nl' ? 'Beurt overgeslagen' : 'Turn skipped'}
                  </span>
                  <span className="font-mono text-[11px]">
                    {lang === 'nl' ? 'Extra tegel geopend' : 'Next tile opened'}
                  </span>
                </div>
              );
            }
            const g = attempt.feedback;
            return (
              <div
                key={g.guess.iso2}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm dark:border-[#243247] dark:bg-[#151F32]"
              >
                <span className="flex min-w-0 items-center gap-2 font-semibold text-[#0F1B2D] dark:text-white">
                  <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] border border-[#CBD5E1] dark:border-[#334155]">
                    <SvgFlag iso2={g.guess.iso2} title={g.guess.nameEn} />
                  </span>
                  <span className="truncate">{lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}</span>
                  {!hardMode && g.isNeighbor && !g.isCorrect && (
                    <span className="shrink-0 rounded bg-[#EEF3FA] px-1.5 py-0.5 text-[10px] font-bold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
                      {lang === 'nl' ? 'Buurland' : 'Neighbor'}
                    </span>
                  )}
                </span>
                <span
                  className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                    g.isCorrect
                      ? colorblind
                        ? 'text-[#0072B2] dark:text-[#38BDF8]'
                        : 'text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'text-[#526075] dark:text-[#CBD5E1]'
                  }`}
                >
                  {g.isCorrect
                    ? '✓ Correct'
                    : hardMode
                      ? `${g.distanceKm.toLocaleString()} km · ${g.proximity}%`
                      : `${g.distanceKm.toLocaleString()} km · ${g.bearing.arrow} ${g.bearing.cardinal} · ${g.proximity}%`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (singleRoundMode) return body;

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
      hardMode={hardMode}
      hardModeLocked={hardModeLocked}
      onToggleHardMode={onToggleHardMode}
    >
      {body}
    </GameShell>
  );
};
