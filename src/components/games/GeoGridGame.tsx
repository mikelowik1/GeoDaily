import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { COUNTRIES, CountryData } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT, formatContinent } from '../../data/i18n';
import {
  buildEmojiShareCard,
  generateGeoGridPuzzle,
  getValidCountriesForCell,
  scoreGeoGrid,
} from '../../engine/gameLogic';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl } from '../../utils/shareUtils';

interface GeoGridGameProps {
  seed: string;
  modeLabel: string;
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

const MAX_ATTEMPTS = 12;

export const GeoGridGame: React.FC<GeoGridGameProps> = ({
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
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'geogrid')!;
  const puzzle = useMemo(() => generateGeoGridPuzzle(seed, lang), [seed, lang]);

  const [cells, setCells] = useState<(CountryData | null)[][]>(() => [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const usedIso2s = useMemo(() => {
    const s = new Set<string>();
    cells.forEach((row) => row.forEach((c) => c && s.add(c.iso2)));
    return s;
  }, [cells]);

  const filledCount = usedIso2s.size;

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.map((c) => ({
        id: c.iso2,
        label: lang === 'nl' ? c.nameNl : c.nameEn,
        secondary: formatContinent(c.continent, lang),
        searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang]
  );

  const hitEmoji = colorblind ? '🟦' : '🟩';

  useGameHotkeys({
    enabled: !finished && selectedCell !== null,
    onEscape: () => setSelectedCell(null),
  });

  const findNextEmptyCell = (
    grid: (CountryData | null)[][],
    startR: number,
    startC: number
  ): [number, number] | null => {
    const startLinear = startR * 3 + startC;
    for (let offset = 1; offset <= 9; offset++) {
      const idx = (startLinear + offset) % 9;
      const nr = Math.floor(idx / 3);
      const nc = idx % 3;
      if (!grid[nr][nc]) return [nr, nc];
    }
    return null;
  };

  const conclude = (grid: (CountryData | null)[][]) => {
    setFinished(true);
    setSelectedCell(null);
    const count = grid.flat().filter(Boolean).length;
    const score = scoreGeoGrid(count);
    const emojiRows = grid.map((r) => r.map((c) => (c ? hitEmoji : '⬜')).join(''));
    onComplete?.(score, 1000, emojiRows);
  };

  const handleSelectCountry = (opt: FuzzyOption<CountryData>) => {
    if (!selectedCell || finished) return;
    const [r, c] = selectedCell;
    const rowCrit = puzzle.rows[r];
    const colCrit = puzzle.cols[c];
    const candidate = opt.value;

    const nextAttempts = attemptsLeft - 1;
    setAttemptsLeft(nextAttempts);

    const rowOk = rowCrit.matches(candidate, lang);
    const colOk = colCrit.matches(candidate, lang);

    if (rowOk && colOk) {
      playSuccess(soundEnabled);
      recordCountryMastery(candidate.iso2, 'geogrid');
      setErrorMsg(null);
      const nextGrid = cells.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? candidate : val))
      );
      setCells(nextGrid);

      const newFilled = nextGrid.flat().filter(Boolean).length;
      if (newFilled === 9 || nextAttempts === 0) {
        conclude(nextGrid);
      } else {
        setSelectedCell(findNextEmptyCell(nextGrid, r, c));
      }
    } else {
      playMiss(soundEnabled);
      const candName = lang === 'nl' ? candidate.nameNl : candidate.nameEn;
      const rowLabel = lang === 'nl' ? rowCrit.labelNl : rowCrit.labelEn;
      const colLabel = lang === 'nl' ? colCrit.labelNl : colCrit.labelEn;
      if (rowOk && !colOk) {
        setErrorMsg(
          lang === 'nl'
            ? `${candName} voldoet wel aan "${rowLabel}", maar niet aan "${colLabel}".`
            : `${candName} matches "${rowLabel}", but not "${colLabel}".`
        );
      } else if (!rowOk && colOk) {
        setErrorMsg(
          lang === 'nl'
            ? `${candName} voldoet wel aan "${colLabel}", maar niet aan "${rowLabel}".`
            : `${candName} matches "${colLabel}", but not "${rowLabel}".`
        );
      } else {
        setErrorMsg(
          lang === 'nl'
            ? `${candName} voldoet aan geen van beide criteria ("${rowLabel}" × "${colLabel}").`
            : `${candName} does not match either "${rowLabel}" or "${colLabel}".`
        );
      }
      if (nextAttempts === 0) {
        conclude(cells);
      }
    }
  };

  const score = scoreGeoGrid(filledCount);
  const gridEmojiRows = cells.map((r) => r.map((c) => (c ? hitEmoji : '⬜')).join(''));

  const summary: GameResultSummary | null = finished
    ? {
        score,
        maxScore: 1000,
        headline:
          filledCount === 9
            ? lang === 'nl'
              ? 'Volledig 3×3 Raster!'
              : 'Perfect 3×3 GeoGrid!'
            : `${filledCount} / 9 ${lang === 'nl' ? 'vakjes gevuld' : 'cells filled'}`,
        subline:
          lang === 'nl'
            ? `Je behaalde ${score} van de 1.000 punten.`
            : `You scored ${score} out of 1,000 points.`,
        emojiPreviewRows: gridEmojiRows,
        shareText: buildEmojiShareCard({
          gameName: 'GeoGrid 3×3',
          dateLabel: modeLabel,
          score,
          maxScore: 1000,
          rows: gridEmojiRows,
          url: getGameShareUrl('geogrid'),
        }),
      }
    : null;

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
      <div className="mx-auto max-w-[820px] space-y-5">
        {/* Status strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCE6] bg-white px-5 py-3.5 text-sm dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="flex items-center gap-4">
            <span className="text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Vakjes' : 'Cells'}:{' '}
              <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-white">{filledCount} / 9</strong>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
              ·
            </span>
            <span className="text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Resterende pogingen' : 'Attempts left'}:{' '}
              <strong className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">{attemptsLeft}</strong>
            </span>
          </div>
          {!finished && filledCount > 0 && (
            <button
              type="button"
              onClick={() => conclude(cells)}
              className="text-xs font-semibold text-[#526075] underline underline-offset-2 hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white"
            >
              {lang === 'nl' ? 'Raster afronden' : 'Finish Grid'}
            </button>
          )}
        </div>

        {/* 3x3 Matrix */}
        <div className="overflow-x-auto rounded-2xl border border-[#D4DCE6] bg-white p-4 dark:border-[#243247] dark:bg-[#111B2E] sm:p-6">
          <div className="grid min-w-[540px] grid-cols-4 gap-3">
            {/* Top-left corner cell */}
            <div className="flex items-center justify-center rounded-xl bg-[#F7F8FA] p-3 text-center text-xs font-semibold text-[#526075] dark:bg-[#151F32] dark:text-[#94A3B8]">
              GeoGrid 3×3
            </div>

            {/* Column headers */}
            {puzzle.cols.map((col) => (
              <div
                key={col.id}
                className="flex items-center justify-center rounded-xl bg-[#EEF3FA] p-3 text-center text-xs font-bold text-[#003082] dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD] sm:text-sm"
              >
                {lang === 'nl' ? col.labelNl : col.labelEn}
              </div>
            ))}

            {/* Rows */}
            {puzzle.rows.map((row, rIdx) => (
              <React.Fragment key={row.id}>
                <div className="flex items-center justify-center rounded-xl bg-[#EEF3FA] p-3 text-center text-xs font-bold text-[#003082] dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD] sm:text-sm">
                  {lang === 'nl' ? row.labelNl : row.labelEn}
                </div>

                {puzzle.cols.map((col, cIdx) => {
                  const filled = cells[rIdx][cIdx];
                  const isSelected =
                    selectedCell !== null && selectedCell[0] === rIdx && selectedCell[1] === cIdx;
                  const sampleCount = puzzle.validCounts[rIdx][cIdx];
                  const sampleAnswer =
                    finished && !filled ? getValidCountriesForCell(row, col, lang)[0] : null;

                  return (
                    <button
                      key={`${row.id}-${col.id}`}
                      type="button"
                      disabled={Boolean(filled) || finished}
                      aria-label={`Cell ${lang === 'nl' ? row.labelNl : row.labelEn} and ${lang === 'nl' ? col.labelNl : col.labelEn}`}
                      onClick={() => {
                        setErrorMsg(null);
                        setSelectedCell([rIdx, cIdx]);
                      }}
                      className={`flex min-h-[104px] flex-col items-center justify-center rounded-xl border p-3 text-center transition-all ${
                        filled
                          ? colorblind
                            ? 'border-[#0072B2] bg-[#EBF5FB] dark:border-[#38BDF8]/50 dark:bg-[#0C2538]'
                            : 'border-[#0D9488] bg-[#ECFDF5] dark:border-[#14B8A6]/50 dark:bg-[#0D2A29]'
                          : isSelected
                            ? 'border-[#003082] bg-[#EEF3FA] ring-2 ring-[#003082]/25 dark:border-[#60A5FA] dark:bg-[#1E3A5F]/60 dark:ring-[#60A5FA]/30'
                            : 'border-[#D4DCE6] bg-[#F7F8FA] hover:border-[#003082] hover:bg-white dark:border-[#243247] dark:bg-[#151F32] dark:hover:border-[#60A5FA] dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      {filled ? (
                        <>
                          <div className="mb-1.5 h-7 w-11 overflow-hidden rounded border border-[#CBD5E1] dark:border-[#334155]">
                            <SvgFlag iso2={filled.iso2} title={filled.nameEn} />
                          </div>
                          <span className="text-xs font-bold text-[#0F1B2D] dark:text-white">
                            {lang === 'nl' ? filled.nameNl : filled.nameEn}
                          </span>
                          <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium text-[#0D9488] dark:text-[#5EEAD4]">
                            <Check className="h-3 w-3" /> {sampleCount}{' '}
                            {lang === 'nl' ? 'opties' : 'valid'}
                          </span>
                        </>
                      ) : sampleAnswer ? (
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          <div className="text-[10px]">{lang === 'nl' ? 'Bijv.' : 'e.g.'}</div>
                          <div className="font-semibold text-[#334155] dark:text-[#CBD5E1]">
                            {lang === 'nl' ? sampleAnswer.nameNl : sampleAnswer.nameEn}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          {isSelected
                            ? lang === 'nl'
                              ? 'Kies land ↓'
                              : 'Pick below ↓'
                            : lang === 'nl'
                              ? 'Selecteer'
                              : 'Select'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Inline Active Cell Search Panel */}
        {selectedCell && !finished && (
          <div className="rounded-2xl border border-[#003082] bg-white p-5 shadow-sm dark:border-[#3B82F6] dark:bg-[#111B2E]">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                {lang === 'nl'
                  ? puzzle.rows[selectedCell[0]].labelNl
                  : puzzle.rows[selectedCell[0]].labelEn}{' '}
                <span className="text-[#003082] dark:text-[#60A5FA]">×</span>{' '}
                {lang === 'nl'
                  ? puzzle.cols[selectedCell[1]].labelNl
                  : puzzle.cols[selectedCell[1]].labelEn}
              </div>
              <button
                type="button"
                aria-label="Cancel cell selection"
                onClick={() => setSelectedCell(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#526075] hover:bg-[#F1F4F8] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <FuzzySearchInput
              options={options}
              onSelect={handleSelectCountry}
              excludeIds={usedIso2s}
              placeholder={t.guessPlaceholderCountry}
              submitLabel={t.submitGuess}
              ariaLabel="Select country for GeoGrid cell"
              autoFocus
            />

            {errorMsg && (
              <p className="mt-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]" role="alert">
                {errorMsg}
              </p>
            )}
          </div>
        )}
      </div>
    </GameShell>
  );
};
