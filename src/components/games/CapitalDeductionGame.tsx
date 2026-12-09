import React, { useMemo, useState } from 'react';
import { COUNTRIES, CountryData, formatPopulation } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  CapitalDeductionFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCapitalDeduction,
  pickCountryForGame,
} from '../../engine/gameLogic';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';

interface CapitalDeductionGameProps {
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

const MAX_GUESSES = 7;

export const CapitalDeductionGame: React.FC<CapitalDeductionGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'capitaldeduction')!;

  const target = useMemo(
    () => pickCountryForGame('capitaldeduction', seed, region),
    [seed, region]
  );

  const [guesses, setGuesses] = useState<CapitalDeductionFeedback[]>([]);
  const solved = guesses.some((g) => g.isCorrect);
  const failed = !solved && guesses.length >= MAX_GUESSES;
  const done = solved || failed;

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.map((c) => ({
        id: c.iso2,
        label: `${lang === 'nl' ? c.nameNl : c.nameEn} (${lang === 'nl' ? c.capitalNl : c.capitalEn})`,
        secondary: c.continent,
        searchTerms: [c.nameEn, c.nameNl, c.capitalEn, c.capitalNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang]
  );

  const handleGuess = (opt: FuzzyOption<CountryData>) => {
    if (done) return;
    const fb = evaluateCapitalDeduction(opt.value, target, lang);
    const next = [...guesses, fb];
    setGuesses(next);

    if (fb.isCorrect) {
      playSuccess(soundEnabled);
      recordCountryMastery(target.iso2, 'capitaldeduction');
    } else {
      playMiss(soundEnabled);
    }

    if (fb.isCorrect || next.length >= MAX_GUESSES) {
      const score = fb.isCorrect ? Math.max(250, 1000 - (next.length - 1) * 125) : 0;
      const rows = next.map(
        (g) =>
          `${g.continentMatch ? '🟩' : '⬜'}${g.capitalInitialMatch ? '🟩' : '⬜'}${g.currencyMatch ? '🟩' : '⬜'}${g.languageMatch === 'exact' ? '🟩' : g.languageMatch === 'partial' ? '🟨' : '⬜'}${g.populationCompare === 'equal' ? '🟩' : g.populationCompare === 'higher' ? '⬆️' : '⬇️'}`
      );
      onComplete?.(score, 1000, rows);
    }
  };

  const finalScore = solved ? Math.max(250, 1000 - (guesses.length - 1) * 125) : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;
  const targetCap = lang === 'nl' ? target.capitalNl : target.capitalEn;

  const matchClass = colorblind
    ? 'bg-[#0072B2] text-white'
    : 'bg-[#0D9488] text-white';
  const partialClass = colorblind
    ? 'bg-[#E69F00] text-[#0F1B2D]'
    : 'bg-[#F59E0B] text-[#0F1B2D]';
  const missClass = 'bg-[#EDF1F6] text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]';

  const summary: GameResultSummary | null = done
    ? {
        score: finalScore,
        maxScore: 1000,
        headline: `${targetName} — ${targetCap}`,
        subline: `${target.continent} · ${target.currency} (${target.currencyCode}) · ${formatPopulation(target.populationM, lang)}`,
        emojiPreviewRows: guesses.map(
          (g) =>
            `${g.continentMatch ? '🟩' : '⬜'}${g.capitalInitialMatch ? '🟩' : '⬜'}${g.currencyMatch ? '🟩' : '⬜'}${g.languageMatch === 'exact' ? '🟩' : g.languageMatch === 'partial' ? '🟨' : '⬜'}${g.populationCompare === 'equal' ? '🟩' : g.populationCompare === 'higher' ? '⬆️' : '⬇️'}`
        ),
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Hoofdstad & Feiten' : 'Capital & Stats',
          dateLabel: modeLabel,
          score: finalScore,
          maxScore: 1000,
          rows: guesses.map(
            (g) =>
              `${g.continentMatch ? '🟩' : '⬜'}${g.capitalInitialMatch ? '🟩' : '⬜'}${g.currencyMatch ? '🟩' : '⬜'}${g.languageMatch === 'exact' ? '🟩' : g.languageMatch === 'partial' ? '🟨' : '⬜'}${g.populationCompare === 'equal' ? '🟩' : g.populationCompare === 'higher' ? '⬆️' : '⬇️'}`
          ),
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span>
              {lang === 'nl'
                ? 'Zoek op land of hoofdstad'
                : 'Search by country or capital'}
              {' · '}
              {guesses.length} / {MAX_GUESSES}
            </span>
            {done && (
              <span className="font-semibold text-[#003082] dark:text-[#93C5FD]">
                {targetName} ({targetCap})
              </span>
            )}
          </div>
          <FuzzySearchInput
            options={options}
            onSelect={handleGuess}
            excludeIds={new Set(guesses.map((g) => g.guess.iso2))}
            disabled={done}
            placeholder={
              lang === 'nl'
                ? 'Typ land of hoofdstad (bijv. Frankrijk, Parijs)...'
                : 'Type a country or capital (e.g. France, Paris)...'
            }
            submitLabel={t.submitGuess}
            ariaLabel="Guess country or capital"
          />
        </div>

        {/* Attribute Deduction Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#D4DCE6] bg-white dark:border-[#243247] dark:bg-[#111B2E]">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E7EE] bg-[#F7F8FA] text-[#526075] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#94A3B8]">
                <th className="px-4 py-3 font-semibold">
                  {lang === 'nl' ? 'Land & Hoofdstad' : 'Country & Capital'}
                </th>
                <th className="px-3 py-3 font-semibold">
                  {lang === 'nl' ? 'Continent' : 'Continent'}
                </th>
                <th className="px-3 py-3 font-semibold">
                  {lang === 'nl' ? 'Hoofdstad 1e' : 'Capital 1st'}
                </th>
                <th className="px-3 py-3 font-semibold">
                  {lang === 'nl' ? 'Valuta' : 'Currency'}
                </th>
                <th className="px-3 py-3 font-semibold">
                  {lang === 'nl' ? 'Taal' : 'Language'}
                </th>
                <th className="px-3 py-3 font-semibold">
                  {lang === 'nl' ? 'Inwoners' : 'Population'}
                </th>
                <th className="px-4 py-3 font-semibold">
                  {lang === 'nl' ? 'Afstand' : 'Distance'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#243247]">
              {guesses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#7C8BA1] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Doe je eerste gok om aanwijzingen voor valuta, taal, bevolking en afstand te ontvangen.'
                      : 'Submit your first guess to reveal currency, language, population, and compass distance clues.'}
                  </td>
                </tr>
              ) : (
                guesses.map((g) => (
                  <tr key={g.guess.iso2}>
                    <td className="px-4 py-3 font-semibold text-[#0F1B2D] dark:text-white">
                      <div>{lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}</div>
                      <div className="text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'nl' ? g.guess.capitalNl : g.guess.capitalEn}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 font-medium ${
                          g.continentMatch ? matchClass : missClass
                        }`}
                      >
                        {g.continentMatch ? '✓ ' : ''}
                        {g.guess.continent}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 text-center font-mono font-semibold ${
                          g.capitalInitialMatch ? matchClass : missClass
                        }`}
                      >
                        {g.capitalInitialMatch ? '✓ ' : ''}
                        {(lang === 'nl' ? g.guess.capitalNl : g.guess.capitalEn).charAt(0).toUpperCase()}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 font-medium ${
                          g.currencyMatch ? matchClass : missClass
                        }`}
                      >
                        {g.currencyMatch ? '✓ ' : ''}
                        {g.guess.currencyCode}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 font-medium ${
                          g.languageMatch === 'exact'
                            ? matchClass
                            : g.languageMatch === 'partial'
                              ? partialClass
                              : missClass
                        }`}
                      >
                        {g.languageMatch === 'exact'
                          ? '✓ '
                          : g.languageMatch === 'partial'
                            ? '~ '
                            : ''}
                        {g.guess.languages[0]}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 font-mono font-semibold tabular-nums ${
                          g.populationCompare === 'equal' ? matchClass : missClass
                        }`}
                      >
                        {formatPopulation(g.guess.populationM, lang)}{' '}
                        {g.populationCompare === 'higher'
                          ? '↑'
                          : g.populationCompare === 'lower'
                            ? '↓'
                            : '✓'}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#0F1B2D] tabular-nums dark:text-white">
                      {g.isCorrect
                        ? '0 km ✓'
                        : `${g.distanceKm.toLocaleString()} km ${g.bearing.arrow}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </GameShell>
  );
};
