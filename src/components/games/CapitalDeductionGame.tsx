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
import { SvgFlag } from '../SvgFlag';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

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
  gauntletProgress?: { current: number; total: number; label?: string; nextLabel?: string } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
}

const MAX_GUESSES = 7;

const CONTINENT_NL: Record<string, string> = {
  Europe: 'Europa',
  Asia: 'Azië',
  Africa: 'Afrika',
  'North America': 'Noord-Amerika',
  'South America': 'Zuid-Amerika',
  Oceania: 'Oceanië',
};

function formatContinent(continent: string, lang: Lang): string {
  return lang === 'nl' ? CONTINENT_NL[continent] ?? continent : continent;
}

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
  const [gaveUp, setGaveUp] = useState(false);
  const solved = guesses.some((g) => g.isCorrect);
  const failed = !solved && (guesses.length >= MAX_GUESSES || gaveUp);
  const done = solved || failed;

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.map((c) => ({
        id: c.iso2,
        label: `${lang === 'nl' ? c.nameNl : c.nameEn} (${lang === 'nl' ? c.capitalNl : c.capitalEn})`,
        secondary: formatContinent(c.continent, lang),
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
      const hit = colorblind ? '🟦' : '🟩';
      const partial = colorblind ? '🟧' : '🟨';
      const rows = next.map(
        (g) =>
          `${g.continentMatch ? hit : '⬜'}${g.capitalInitialMatch ? hit : '⬜'}${g.currencyMatch ? hit : '⬜'}${g.languageMatch === 'exact' ? hit : g.languageMatch === 'partial' ? partial : '⬜'}${g.populationCompare === 'equal' ? hit : g.populationCompare === 'higher' ? '⬆️' : '⬇️'}`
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

  const hitEmoji = colorblind ? '🟦' : '🟩';
  const partialEmoji = colorblind ? '🟧' : '🟨';
  const summaryRows = guesses.map(
    (g) =>
      `${g.continentMatch ? hitEmoji : '⬜'}${g.capitalInitialMatch ? hitEmoji : '⬜'}${g.currencyMatch ? hitEmoji : '⬜'}${g.languageMatch === 'exact' ? hitEmoji : g.languageMatch === 'partial' ? partialEmoji : '⬜'}${g.populationCompare === 'equal' ? hitEmoji : g.populationCompare === 'higher' ? '⬆️' : '⬇️'}`
  );

  const handleGiveUp = () => {
    if (done) return;
    setGaveUp(true);
    playMiss(soundEnabled);
    onComplete?.(0, 1000, summaryRows.length > 0 ? summaryRows : ['🏳️']);
  };

  const summary: GameResultSummary | null = done
    ? {
        score: finalScore,
        maxScore: 1000,
        headline: `${targetName} — ${targetCap}`,
        subline: `${formatContinent(target.continent, lang)} · ${target.currency} (${target.currencyCode}) · ${formatPopulation(target.populationM, lang)}`,
        emojiPreviewRows: summaryRows,
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Hoofdstad & Feiten' : 'Capital & Stats',
          dateLabel: modeLabel,
          score: finalScore,
          maxScore: 1000,
          rows: [
            ...summaryRows,
            `${solved ? guesses.length : 'X'}/${MAX_GUESSES} ${lang === 'nl' ? 'pogingen' : 'guesses'}`,
          ],
          url: getGameShareUrl('capitaldeduction'),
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
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span>
              {lang === 'nl'
                ? 'Zoek op land of hoofdstad'
                : 'Search by country or capital'}
              {' · '}
              {guesses.length} / {MAX_GUESSES}
            </span>
            {done ? (
              <span className="font-semibold text-[#003082] dark:text-[#93C5FD]">
                {targetName} ({targetCap})
              </span>
            ) : guesses.length >= 2 ? (
              <button
                type="button"
                onClick={handleGiveUp}
                className="text-xs font-semibold text-[#64748B] underline underline-offset-2 hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:text-[#FCA5A5]"
              >
                {lang === 'nl' ? 'Geef op & onthul' : 'Give up & reveal'}
              </button>
            ) : null}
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

        {/* Mobile Stacked Clue Cards (< sm) */}
        <div className="space-y-3 sm:hidden">
          {guesses.length === 0 ? (
            <div className="rounded-2xl border border-[#D4DCE6] bg-white px-4 py-7 text-center text-sm text-[#7C8BA1] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Doe je eerste gok om aanwijzingen voor valuta, taal, bevolking en afstand te ontvangen.'
                : 'Submit your first guess to reveal currency, language, population, and compass distance clues.'}
            </div>
          ) : (
            guesses.map((g) => (
              <div
                key={`mob-${g.guess.iso2}`}
                className="rounded-2xl border border-[#D4DCE6] bg-white p-4 dark:border-[#243247] dark:bg-[#111B2E]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] border border-[#CBD5E1] dark:border-[#334155]">
                      <SvgFlag iso2={g.guess.iso2} title={g.guess.nameEn} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#0F1B2D] dark:text-white">
                        {lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}
                      </div>
                      <div className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {lang === 'nl' ? g.guess.capitalNl : g.guess.capitalEn}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {g.isCorrect
                      ? '0 km ✓'
                      : `${g.distanceKm.toLocaleString()} km ${g.bearing.arrow}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div
                    className={`rounded-lg px-2.5 py-2 ${g.continentMatch ? matchClass : missClass}`}
                  >
                    <div className="text-[10px] opacity-80">Continent</div>
                    <div className="truncate font-semibold">
                      {g.continentMatch ? '✓ ' : ''}
                      {formatContinent(g.guess.continent, lang)}
                    </div>
                  </div>
                  <div
                    className={`rounded-lg px-2.5 py-2 ${g.capitalInitialMatch ? matchClass : missClass}`}
                  >
                    <div className="text-[10px] opacity-80">
                      {lang === 'nl' ? 'Hoofdstad 1e' : 'Capital 1st'}
                    </div>
                    <div className="font-mono font-semibold">
                      {g.capitalInitialMatch ? '✓ ' : ''}
                      {(lang === 'nl' ? g.guess.capitalNl : g.guess.capitalEn).charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <div
                    className={`rounded-lg px-2.5 py-2 ${g.currencyMatch ? matchClass : missClass}`}
                  >
                    <div className="text-[10px] opacity-80">
                      {lang === 'nl' ? 'Valuta' : 'Currency'}
                    </div>
                    <div className="truncate font-semibold">
                      {g.currencyMatch ? '✓ ' : ''}
                      {g.guess.currencyCode}
                    </div>
                  </div>
                  <div
                    className={`rounded-lg px-2.5 py-2 ${
                      g.languageMatch === 'exact'
                        ? matchClass
                        : g.languageMatch === 'partial'
                          ? partialClass
                          : missClass
                    }`}
                  >
                    <div className="text-[10px] opacity-80">
                      {lang === 'nl' ? 'Taal' : 'Language'}
                    </div>
                    <div className="truncate font-semibold">
                      {g.languageMatch === 'exact'
                        ? '✓ '
                        : g.languageMatch === 'partial'
                          ? '~ '
                          : ''}
                      {g.guess.languages[0]}
                    </div>
                  </div>
                  <div
                    className={`col-span-2 rounded-lg px-2.5 py-2 ${
                      g.populationCompare === 'equal' ? matchClass : missClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] opacity-80">
                        {lang === 'nl' ? 'Inwoners' : 'Population'}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatPopulation(g.guess.populationM, lang)}{' '}
                        {g.populationCompare === 'higher'
                          ? '↑'
                          : g.populationCompare === 'lower'
                            ? '↓'
                            : '✓'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          <div className="rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-3.5 py-2.5 text-[11px] text-[#64748B] dark:border-[#243247] dark:bg-[#0E1729] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Legenda: ✓ = Exact · ~ = Gedeelde taal · ↑/↓ = Doel heeft meer/minder inwoners'
              : 'Legend: ✓ = Exact · ~ = Shared language · ↑/↓ = Target has more/fewer residents'}
          </div>
        </div>

        {/* Desktop & Tablet Attribute Deduction Table (sm+) */}
        <div className="hidden overflow-x-auto rounded-2xl border border-[#D4DCE6] bg-white sm:block dark:border-[#243247] dark:bg-[#111B2E]">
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
                      <div className="flex items-center gap-2.5">
                        <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] border border-[#CBD5E1] dark:border-[#334155]">
                          <SvgFlag iso2={g.guess.iso2} title={g.guess.nameEn} />
                        </span>
                        <div>
                          <div>{lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}</div>
                          <div className="text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                            {lang === 'nl' ? g.guess.capitalNl : g.guess.capitalEn}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div
                        className={`rounded-md px-2.5 py-2 font-medium ${
                          g.continentMatch ? matchClass : missClass
                        }`}
                      >
                        {g.continentMatch ? '✓ ' : ''}
                        {formatContinent(g.guess.continent, lang)}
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
          <div className="border-t border-[#E2E7EE] bg-[#F8FAFC] px-4 py-2.5 text-[11px] text-[#64748B] dark:border-[#243247] dark:bg-[#0E1729] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Legenda: ✓ = Exacte match · ~ = Gedeelde taal · ↑/↓ = Doelland heeft meer/minder inwoners'
              : 'Legend: ✓ = Exact match · ~ = Shared language · ↑/↓ = Target country has more/fewer residents'}
          </div>
        </div>
      </div>
    </GameShell>
  );
};
