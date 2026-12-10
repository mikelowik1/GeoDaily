import React, { useMemo, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { COUNTRIES, CountryData } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  CountryGuessFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCountryGuess,
  pickCountryForGame,
} from '../../engine/gameLogic';
import { getCountryFeatureByNumeric, getWorldFeatures } from '../../utils/worldGeo';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';

interface SilhouetteGameProps {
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

export const SilhouetteGame: React.FC<SilhouetteGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'silhouette')!;

  const target = useMemo(
    () => pickCountryForGame('silhouette', seed, region),
    [seed, region]
  );

  const hardModeAngle = useMemo(() => {
    let h = 0;
    const key = `rot:${seed}:${target.iso2}`;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return 45 + (h % 7) * 45; // 45..315 deg
  }, [seed, target.iso2]);

  const [guesses, setGuesses] = useState<CountryGuessFeedback[]>([]);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const solved = guesses.some((g) => g.isCorrect);
  const failed = !solved && guesses.length >= MAX_GUESSES;
  const done = solved || failed;
  const effectiveRotation = hardMode && !done ? hardModeAngle : rotation;
  const hardModeLocked = guesses.length > 0;

  const countryFeature = useMemo(
    () => getCountryFeatureByNumeric(target.isoNumeric),
    [target.isoNumeric]
  );

  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const silhouettePath = useMemo(() => {
    if (!countryFeature) return '';
    const proj = geoMercator().fitExtent(
      [
        [44, 44],
        [356, 276],
      ],
      countryFeature
    );
    const pathGen = geoPath(proj);
    return pathGen(countryFeature) ?? '';
  }, [countryFeature]);

  // Zoomed regional cartographic inset for microstates/atolls absent from 110m mesh
  const microstateInset = useMemo(() => {
    if (countryFeature) return null;
    const scale =
      target.continent === 'Oceania'
        ? 460
        : target.continent === 'North America'
          ? 1600
          : target.continent === 'Europe'
            ? 1850
            : 1100;
    const proj = geoMercator()
      .center([target.lon, target.lat])
      .scale(scale)
      .translate([200, 160]);
    const pathGen = geoPath(proj);
    const contextPaths = worldFeatures
      .map((f) => ({
        key: f.featureKey,
        d: pathGen(f) ?? '',
      }))
      .filter((item) => item.d.length > 0);
    return { contextPaths };
  }, [countryFeature, target, worldFeatures]);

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

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.guess.iso2)), [guesses]);

  const handleGuess = (opt: FuzzyOption<CountryData>) => {
    if (done) return;
    const fb = evaluateCountryGuess(opt.value, target);
    const next = [...guesses, fb];
    setGuesses(next);

    if (fb.isCorrect) {
      playSuccess(soundEnabled);
      recordCountryMastery(target.iso2, 'silhouette');
    } else {
      playMiss(soundEnabled);
    }

    const isFinishedNow = fb.isCorrect || next.length >= MAX_GUESSES;
    if (isFinishedNow) {
      const score = fb.isCorrect ? Math.max(300, 1000 - (next.length - 1) * 140) : 0;
      const emojiRows = next.map((g) => {
        const blocks = Math.round(g.proximity / 20);
        const fill = colorblind ? '🟦' : '🟩';
        return `${fill.repeat(blocks)}${'⬜'.repeat(5 - blocks)} ${g.isCorrect ? '🎯' : g.bearing.arrow}`;
      });
      if (singleRoundMode && onMultiplayerSubmit) {
        onMultiplayerSubmit({ guessesCount: next.length, solved: fb.isCorrect, score });
      } else {
        onComplete?.(score, 1000, emojiRows);
      }
    }
  };

  const finalScore = solved ? Math.max(300, 1000 - (guesses.length - 1) * 140) : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;

  const summary: GameResultSummary | null =
    done && !singleRoundMode
      ? {
          score: finalScore,
          maxScore: 1000,
          headline: solved
            ? `${targetName}!`
            : lang === 'nl'
              ? `Het was ${targetName}`
              : `It was ${targetName}`,
          subline: solved
            ? lang === 'nl'
              ? `Geraden in ${guesses.length} van ${MAX_GUESSES} pogingen.`
              : `Identified in ${guesses.length} of ${MAX_GUESSES} guesses.`
            : lang === 'nl'
              ? `Hoofdstad: ${target.capitalNl} · Continent: ${target.continent}`
              : `Capital: ${target.capitalEn} · Continent: ${target.continent}`,
          emojiPreviewRows: guesses.map((g) => {
            const blocks = Math.round(g.proximity / 20);
            return `${'🟩'.repeat(blocks)}${'⬜'.repeat(5 - blocks)} ${g.isCorrect ? '🎯' : g.bearing.arrow}`;
          }),
          shareText: buildEmojiShareCard({
            gameName: `${lang === 'nl' ? 'Omtrek-Raadspel' : 'Silhouette Guesser'}${hardMode ? ' 🔥 Hard' : ''}`,
            dateLabel: modeLabel,
            score: finalScore,
            maxScore: 1000,
            rows: guesses.map((g) => {
              const blocks = Math.round(g.proximity / 20);
              return `${'🟩'.repeat(blocks)}${'⬜'.repeat(5 - blocks)} ${g.isCorrect ? '🎯' : g.bearing.arrow}`;
            }),
          }),
        }
      : null;

  const body = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Silhouette Viewport */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            {countryFeature
              ? lang === 'nl'
                ? 'Geïsoleerde Natural Earth omtrek'
                : 'Isolated Natural Earth outline'
              : lang === 'nl'
                ? 'Regionale uitsnede (microstaat)'
                : 'Regional zoom inset (microstate)'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4DCE6] text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.2).toFixed(2))))}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4DCE6] text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            {(!hardMode || done) && (
              <button
                type="button"
                aria-label="Rotate silhouette"
                onClick={() => setRotation((r) => (r + 45) % 360)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4DCE6] text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative flex h-[300px] items-center justify-center overflow-hidden rounded-xl border border-[#E2E7EE] bg-[#EAF1F8] dark:border-[#243247] dark:bg-[#0F1E33]">
          <svg
            viewBox="0 0 400 320"
            className="h-full w-full"
            role="img"
            aria-label={
              countryFeature
                ? 'Mystery country silhouette'
                : 'Regional inset locating mystery microstate'
            }
          >
            <g
              style={{
                transform: `translate(200px, 160px) scale(${zoom}) rotate(${effectiveRotation}deg) translate(-200px, -160px)`,
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {countryFeature ? (
                <path
                  d={silhouettePath}
                  strokeWidth="1"
                  className={
                    solved
                      ? colorblind
                        ? 'fill-[#0072B2] stroke-white dark:fill-[#38BDF8] dark:stroke-[#0F1E33]'
                        : 'fill-[#0D9488] stroke-white dark:fill-[#14B8A6] dark:stroke-[#0F1E33]'
                      : 'fill-[#0F1B2D] stroke-white dark:fill-[#E2E8F0] dark:stroke-[#0F1E33]'
                  }
                />
              ) : (
                <>
                  {/* Subtle cartographic crosshair lines */}
                  <line
                    x1="200"
                    y1="0"
                    x2="200"
                    y2="320"
                    strokeDasharray="4 4"
                    className="stroke-[#94A3B8]/50 dark:stroke-[#475569]/60"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="160"
                    x2="400"
                    y2="160"
                    strokeDasharray="4 4"
                    className="stroke-[#94A3B8]/50 dark:stroke-[#475569]/60"
                    strokeWidth="1"
                  />
                  {/* Surrounding land / bordering coastlines in muted cartographic tone */}
                  {microstateInset?.contextPaths.map((p) => (
                    <path
                      key={p.key}
                      d={p.d}
                      strokeWidth="0.9"
                      className="fill-[#CBD5E1] stroke-[#94A3B8] dark:fill-[#1E293B] dark:stroke-[#475569]"
                    />
                  ))}
                  {/* Highlighted microstate precision reticle */}
                  <circle
                    cx="200"
                    cy="160"
                    r="24"
                    fill="none"
                    strokeWidth="1.75"
                    strokeDasharray="5 3"
                    className={
                      solved
                        ? colorblind
                          ? 'stroke-[#0072B2] dark:stroke-[#38BDF8]'
                          : 'stroke-[#0D9488] dark:stroke-[#2DD4BF]'
                        : 'stroke-[#003082] dark:stroke-[#F5B700]'
                    }
                  />
                  <circle
                    cx="200"
                    cy="160"
                    r="8"
                    strokeWidth="2.5"
                    className={
                      solved
                        ? colorblind
                          ? 'fill-[#0072B2] stroke-white dark:fill-[#38BDF8] dark:stroke-[#0F1E33]'
                          : 'fill-[#0D9488] stroke-white dark:fill-[#14B8A6] dark:stroke-[#0F1E33]'
                        : 'fill-[#DC2626] stroke-white dark:fill-[#F5B700] dark:stroke-[#0F1E33]'
                    }
                  />
                </>
              )}
            </g>
          </svg>
        </div>
      </div>

      {/* Input & Distance/Bearing History */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-6">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
          <span>
            {lang === 'nl' ? 'Pogingen' : 'Guesses'}: {guesses.length} / {MAX_GUESSES}
          </span>
          {done && <span className="font-semibold text-[#003082] dark:text-[#93C5FD]">{targetName}</span>}
        </div>

        <FuzzySearchInput
          options={options}
          onSelect={handleGuess}
          excludeIds={guessedIds}
          disabled={done}
          placeholder={t.guessPlaceholderCountry}
          submitLabel={t.submitGuess}
          ariaLabel="Guess country"
        />

        <div className="mt-5 space-y-2.5">
          {Array.from({ length: MAX_GUESSES }).map((_, idx) => {
            const g = guesses[idx];
            if (!g) {
              return (
                <div
                  key={idx}
                  className="flex h-11 items-center rounded-lg border border-dashed border-[#DCE3EC] px-3.5 text-xs text-[#94A3B8] dark:border-[#243247] dark:text-[#64748B]"
                >
                  {lang === 'nl' ? `Poging ${idx + 1}` : `Guess ${idx + 1}`}
                </div>
              );
            }
            const barColor = g.isCorrect
              ? colorblind
                ? 'bg-[#0072B2] dark:bg-[#38BDF8]'
                : 'bg-[#0D9488] dark:bg-[#14B8A6]'
              : g.proximity >= 75
                ? colorblind
                  ? 'bg-[#E69F00]'
                  : 'bg-[#F59E0B]'
                : 'bg-[#64748B]';
            return (
              <div
                key={g.guess.iso2}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm dark:border-[#243247] dark:bg-[#151F32]"
              >
                <span className="font-semibold text-[#0F1B2D] dark:text-white">
                  {lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}
                </span>
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span className="text-[#334155] dark:text-[#CBD5E1]">
                    {g.isCorrect ? '0 km' : `${g.distanceKm.toLocaleString()} km`}
                  </span>
                  <span className="w-9 text-center font-semibold text-[#003082] dark:text-[#93C5FD]">
                    {g.isCorrect ? '✓' : hardMode ? '•' : `${g.bearing.arrow} ${g.bearing.cardinal}`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-14 overflow-hidden rounded-full bg-[#DCE3EC] dark:bg-[#243247]">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${g.proximity}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-semibold text-[#0F1B2D] dark:text-white">
                      {g.proximity}%
                    </span>
                  </div>
                </div>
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
