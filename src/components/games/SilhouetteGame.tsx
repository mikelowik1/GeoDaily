import React, { useEffect, useMemo, useState } from 'react';
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo';
import { Compass, Map as MapIcon, RotateCcw, RotateCw } from 'lucide-react';
import { COUNTRIES, CountryData } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT, formatContinent } from '../../data/i18n';
import {
  CountryGuessFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCountryGuess,
  pickCountryForGame,
} from '../../engine/gameLogic';
import {
  buildCountryContextMap,
  getCountryFeatureByNumeric,
  getMainlandSilhouetteFeature,
  getWorldFeatures,
  projectCountrySilhouette,
} from '../../utils/worldGeo';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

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

function formatCoord(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr}`;
}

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
  const [rotation, setRotation] = useState(0);
  const [viewMode, setViewMode] = useState<'silhouette' | 'context'>('silhouette');

  const solved = guesses.some((g) => g.isCorrect);
  const failed = !solved && guesses.length >= MAX_GUESSES;
  const done = solved || failed;
  const effectiveRotation = hardMode && !done ? hardModeAngle : rotation;
  const hardModeLocked = guesses.length > 0;

  // Automatically reveal the true regional map context when the round finishes
  useEffect(() => {
    if (done) {
      setViewMode('context');
      setRotation(0);
    } else {
      setViewMode('silhouette');
    }
  }, [done]);

  const countryFeature = useMemo(
    () => getCountryFeatureByNumeric(target.isoNumeric),
    [target.isoNumeric]
  );

  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const silhouetteFeature = useMemo(
    () => (countryFeature ? getMainlandSilhouetteFeature(countryFeature, target.iso2) : null),
    [countryFeature, target.iso2]
  );

  const silhouetteProjection = useMemo(
    () => (silhouetteFeature ? projectCountrySilhouette(silhouetteFeature, 400, 320, 32) : null),
    [silhouetteFeature]
  );

  // Regional context map showing neighboring countries & sea around the target once finished
  const contextMap = useMemo(() => {
    if (!done || !silhouetteFeature) return null;
    return buildCountryContextMap(
      silhouetteFeature,
      target.isoNumeric,
      worldFeatures,
      400,
      320
    );
  }, [done, silhouetteFeature, target.isoNumeric, worldFeatures]);

  // Zoomed regional inset for the single microstate absent from 50m mesh (Tuvalu)
  const microstateInset = useMemo(() => {
    if (countryFeature) return null;
    const proj = geoAzimuthalEqualArea()
      .rotate([-target.lon, -target.lat])
      .scale(target.continent === 'Oceania' ? 420 : 1400)
      .translate([200, 160])
      .clipExtent([
        [-240, -200],
        [640, 520],
      ]);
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
        secondary: formatContinent(c.continent, lang),
        searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang]
  );

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.guess.iso2)), [guesses]);

  const buildGuessRows = (items: CountryGuessFeedback[]) =>
    items.map((g) => {
      const blocks = Math.round(g.proximity / 20);
      const fill = colorblind ? '🟦' : '🟩';
      const indicator = g.isCorrect
        ? '🎯'
        : hardMode
          ? '•'
          : g.isNeighbor
            ? '🔥'
            : g.bearing.arrow;
      return `${fill.repeat(blocks)}${'⬜'.repeat(5 - blocks)} ${indicator}`;
    });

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
      const emojiRows = [
        `${fb.isCorrect ? next.length : 'X'}/${MAX_GUESSES}`,
        ...buildGuessRows(next),
      ];
      if (singleRoundMode && onMultiplayerSubmit) {
        onMultiplayerSubmit({ guessesCount: next.length, solved: fb.isCorrect, score });
      } else {
        onComplete?.(score, 1000, emojiRows);
      }
    }
  };

  const finalScore = solved ? Math.max(300, 1000 - (guesses.length - 1) * 140) : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;

  const shareRows = buildGuessRows(guesses);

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
              ? `Hoofdstad: ${target.capitalNl} · Continent: ${formatContinent(target.continent, lang)}`
              : `Capital: ${target.capitalEn} · Continent: ${formatContinent(target.continent, lang)}`,
          emojiPreviewRows: shareRows,
          shareText: buildEmojiShareCard({
            gameName: `${lang === 'nl' ? 'Omtrek-Raadspel' : 'Silhouette Guesser'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
            dateLabel: modeLabel,
            score: finalScore,
            maxScore: 1000,
            rows: [
              `${solved ? guesses.length : 'X'}/${MAX_GUESSES}`,
              ...shareRows,
            ],
            url: getGameShareUrl('silhouette'),
          }),
        }
      : null;

  const showingContext = done && viewMode === 'context' && Boolean(contextMap);

  const highlightFillClass = solved
    ? colorblind
      ? 'fill-[#0072B2] stroke-white dark:fill-[#38BDF8] dark:stroke-[#0A1628]'
      : 'fill-[#0D9488] stroke-white dark:fill-[#14B8A6] dark:stroke-[#0A1628]'
    : failed
      ? colorblind
        ? 'fill-[#D55E00] stroke-white dark:fill-[#FB923C] dark:stroke-[#0A1628]'
        : 'fill-[#DC2626] stroke-white dark:fill-[#F87171] dark:stroke-[#0A1628]'
      : 'fill-[#0F1B2D] stroke-white dark:fill-[#F1F5F9] dark:stroke-[#0A1628]';

  const body = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* High-Contrast Silhouette & Post-Round Context Map Viewport */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {done && contextMap ? (
            <div className="inline-flex rounded-lg bg-[#E8EEF5] p-0.5 dark:bg-[#1E293B]">
              <button
                type="button"
                data-testid="silhouette-context-tab"
                onClick={() => setViewMode('context')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  showingContext
                    ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                    : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Ligging op kaart' : 'Map Location'}</span>
              </button>
              <button
                type="button"
                data-testid="silhouette-outline-tab"
                onClick={() => setViewMode('silhouette')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  !showingContext
                    ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                    : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white'
                }`}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Omtrek' : 'Outline'}</span>
              </button>
            </div>
          ) : (
            <span className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              {countryFeature
                ? lang === 'nl'
                  ? 'Natural Earth 1:50m · Oppervlaktegetrouw'
                  : 'Natural Earth 1:50m · Equal-area'
                : lang === 'nl'
                  ? 'Regionale uitsnede (microstaat)'
                  : 'Regional zoom inset (microstate)'}
            </span>
          )}

          {!showingContext && (!hardMode || done) && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={lang === 'nl' ? 'Omtrek draaien' : 'Rotate silhouette'}
                title={lang === 'nl' ? 'Omtrek 45° draaien' : 'Rotate silhouette 45°'}
                onClick={() => setRotation((r) => (r + 45) % 360)}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4DCE6] text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              {rotation !== 0 && (
                <button
                  type="button"
                  aria-label={lang === 'nl' ? 'Rotatie herstellen' : 'Reset rotation'}
                  title={lang === 'nl' ? 'Rotatie herstellen' : 'Reset rotation'}
                  onClick={() => setRotation(0)}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4DCE6] text-[#334155] hover:bg-[#F1F4F8] dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={400}
            height={320}
            svgClassName="h-[310px] w-full"
            ariaLabel={
              showingContext
                ? `${targetName} regional map location`
                : countryFeature
                  ? 'Mystery country silhouette'
                  : 'Regional inset locating mystery microstate'
            }
            lang={lang}
            maxScale={8}
            enableDoubleClickZoom
            resetKey={`${seed}-${target.iso2}-${viewMode}`}
            focusBounds={showingContext ? (contextMap?.targetBounds ?? null) : null}
            focusPadding={52}
            focusMaxScale={3.5}
            focusLabel={lang === 'nl' ? `Zoom in op ${targetName}` : `Zoom to ${targetName}`}
            testId="silhouette-map"
          >
            {({ scale }) => (
              <g
                transform={
                  showingContext || effectiveRotation === 0
                    ? undefined
                    : `rotate(${effectiveRotation} 200 160)`
                }
              >
                {showingContext && contextMap ? (
                  <>
                    {/* Neighboring landmasses first, then highlighted target on top */}
                    {contextMap.paths
                      .filter((p) => !p.isTarget)
                      .map((p) => (
                        <path
                          key={p.key}
                          d={p.d}
                          vectorEffect="non-scaling-stroke"
                          strokeWidth="0.9"
                          className="fill-white stroke-[#94A3B8] dark:fill-[#1B2940] dark:stroke-[#3B4F6B]"
                        />
                      ))}
                    {contextMap.paths
                      .filter((p) => p.isTarget)
                      .map((p) => (
                        <path
                          key={p.key}
                          d={p.d}
                          vectorEffect="non-scaling-stroke"
                          strokeWidth="1.5"
                          className={highlightFillClass}
                        />
                      ))}
                    {/* Subtle pulse marker for tiny nations on context map */}
                    {contextMap.centerPoint && (
                      <circle
                        cx={contextMap.centerPoint[0]}
                        cy={contextMap.centerPoint[1]}
                        r={4.5 / Math.pow(scale, 0.72)}
                        vectorEffect="non-scaling-stroke"
                        strokeWidth="1.5"
                        className="fill-[#FFC917] stroke-[#0F1B2D] dark:stroke-[#0A1628]"
                      />
                    )}
                  </>
                ) : countryFeature && silhouetteProjection ? (
                  <path
                    d={silhouetteProjection.pathD}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    className={highlightFillClass}
                    style={{
                      filter: 'drop-shadow(0 3px 6px rgba(15, 27, 45, 0.16))',
                    }}
                  />
                ) : (
                  <>
                    {/* Subtle crosshair lines for microstate regional inset */}
                    <line
                      x1="200"
                      y1="-200"
                      x2="200"
                      y2="520"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-[#64748B]/40 dark:stroke-[#475569]/60"
                      strokeWidth="1"
                    />
                    <line
                      x1="-240"
                      y1="160"
                      x2="640"
                      y2="160"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-[#64748B]/40 dark:stroke-[#475569]/60"
                      strokeWidth="1"
                    />
                    {microstateInset?.contextPaths.map((p) => (
                      <path
                        key={p.key}
                        d={p.d}
                        vectorEffect="non-scaling-stroke"
                        strokeWidth="0.9"
                        className="fill-white stroke-[#94A3B8] dark:fill-[#1B2940] dark:stroke-[#3B4F6B]"
                      />
                    ))}
                    <circle
                      cx="200"
                      cy="160"
                      r={24 / Math.pow(scale, 0.75)}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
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
                      r={7.5 / Math.pow(scale, 0.75)}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth="2.2"
                      className={
                        solved
                          ? colorblind
                            ? 'fill-[#0072B2] stroke-white dark:fill-[#38BDF8] dark:stroke-[#0A1628]'
                            : 'fill-[#0D9488] stroke-white dark:fill-[#14B8A6] dark:stroke-[#0A1628]'
                          : 'fill-[#DC2626] stroke-white dark:fill-[#F5B700] dark:stroke-[#0A1628]'
                      }
                    />
                  </>
                )}
              </g>
            )}
          </ZoomableSvgMap>

          {/* Clean Post-Round Location & Flag Overlay Chip */}
          {done && (
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-2 rounded-lg border border-[#CBD5E1]/90 bg-white/95 px-2.5 py-1.5 shadow-xs backdrop-blur-xs dark:border-[#334155] dark:bg-[#0F172A]/95">
              <div className="h-4 w-6 overflow-hidden rounded-[2px] border border-black/10">
                <SvgFlag iso2={target.iso2} title={targetName} />
              </div>
              <span className="text-xs font-bold text-[#0F1B2D] dark:text-white">
                {targetName}
              </span>
              <span className="font-mono text-[11px] text-[#526075] tabular-nums dark:text-[#94A3B8]">
                {formatCoord(target.lat, target.lon)}
              </span>
            </div>
          )}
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
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-black/10">
                    <SvgFlag iso2={g.guess.iso2} title={g.guess.nameEn} />
                  </span>
                  <span className="truncate font-semibold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}
                  </span>
                  {g.isNeighbor && !g.isCorrect && !hardMode && (
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        colorblind
                          ? 'bg-[#FFEDD5] text-[#9A3412] dark:bg-[#431407] dark:text-[#FDBA74]'
                          : 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {lang === 'nl' ? 'Buurland' : 'Neighbor'}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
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
