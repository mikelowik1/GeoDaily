import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { CheckCircle2, Flag, XCircle } from 'lucide-react';
import {
  COUNTRIES,
  COUNTRY_BY_ISO2,
  COUNTRY_BY_NUMERIC,
  CountryData,
  getCountryAreaKm2,
} from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT, formatContinent } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generateNeighborRushPuzzle,
  scoreNeighborRush,
} from '../../engine/gameLogic';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import {
  getMainlandSilhouetteFeature,
  getWorldFeatures,
  hasCountryPolygon,
} from '../../utils/worldGeo';
import { SvgBounds, boundsFromPoints } from '../../utils/mapViewport';
import { FuzzyOption, FuzzySearchInput } from '../FuzzySearchInput';
import { GameResultSummary, GameShell } from '../GameShell';
import { SvgFlag } from '../SvgFlag';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { recordCountryMastery } from '../../utils/passportStorage';
import { getGameShareUrl } from '../../utils/shareUtils';

interface NeighborRushGameProps {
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

export const NeighborRushGame: React.FC<NeighborRushGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'neighborrush')!;
  const puzzle = useMemo(
    () => generateNeighborRushPuzzle(seed, region),
    [seed, region]
  );

  const [foundIso2s, setFoundIso2s] = useState<string[]>([]);
  const [wrongIso2s, setWrongIso2s] = useState<string[]>([]);
  const [gaveUp, setGaveUp] = useState(false);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const neighborSet = useMemo(() => new Set(puzzle.neighbors), [puzzle.neighbors]);
  const allFound = foundIso2s.length === puzzle.neighbors.length;
  const outOfLives = wrongIso2s.length >= puzzle.maxMistakes;
  const done = allFound || outOfLives || gaveUp;

  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  // Auto-frame map cleanly using fitExtent on the target country and all its bordering neighbors
  const { mapPaths, microstateMarkers, resultBounds } = useMemo(() => {
    const featureByNumeric = new Map(worldFeatures.map((f) => [f.isoNumeric, f]));
    const neighborhoodIsos = Array.from(new Set([puzzle.target.iso2, ...puzzle.neighbors]));
    const neighborhoodFeatures: Feature<Geometry>[] = [];

    for (const iso of neighborhoodIsos) {
      const c = COUNTRY_BY_ISO2.get(iso);
      if (!c) continue;
      const feat = featureByNumeric.get(c.isoNumeric);
      if (feat) {
        neighborhoodFeatures.push(getMainlandSilhouetteFeature(feat, c.iso2));
      } else {
        neighborhoodFeatures.push({
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        });
      }
    }

    const neighborhoodCollection: FeatureCollection<Geometry> = {
      type: 'FeatureCollection',
      features: neighborhoodFeatures,
    };

    const proj = geoNaturalEarth1().rotate([-puzzle.target.lon, 0]);
    if (neighborhoodFeatures.length > 0) {
      proj.fitExtent(
        [
          [56, 44],
          [624, 326],
        ],
        neighborhoodCollection
      );
      const rawScale = proj.scale();
      const clampedScale = Math.min(920, Math.max(165, rawScale));
      if (Math.abs(clampedScale - rawScale) > 0.5) {
        const [tx, ty] = proj.translate();
        const ratio = clampedScale / rawScale;
        proj
          .scale(clampedScale)
          .translate([340 + (tx - 340) * ratio, 185 + (ty - 185) * ratio]);
      }
    } else {
      const fallbackScale = puzzle.target.continent === 'Europe' ? 760 : 460;
      proj
        .center([0, puzzle.target.lat])
        .scale(fallbackScale)
        .translate([340, 185]);
    }

    const pathGen = geoPath(proj);
    const markers = COUNTRIES.filter(
      (c) =>
        c.borders.length > 0 &&
        (!hasCountryPolygon(c.isoNumeric) || getCountryAreaKm2(c.iso2) < 2500)
    )
      .map((country) => {
        const pt = proj([country.lon, country.lat]);
        if (!pt) return null;
        return { country, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: CountryData; x: number; y: number } => m !== null);

    let computedBounds: SvgBounds | null = null;
    if (neighborhoodFeatures.length > 0) {
      const [[x0, y0], [x1, y1]] = pathGen.bounds(neighborhoodCollection);
      if (
        Number.isFinite(x0) &&
        Number.isFinite(y0) &&
        Number.isFinite(x1) &&
        Number.isFinite(y1)
      ) {
        computedBounds = {
          minX: Math.max(0, Math.min(680, x0)),
          minY: Math.max(0, Math.min(370, y0)),
          maxX: Math.max(0, Math.min(680, x1)),
          maxY: Math.max(0, Math.min(370, y1)),
        };
      }
    }
    if (!computedBounds) {
      computedBounds = boundsFromPoints([proj([puzzle.target.lon, puzzle.target.lat])], 32);
    }

    return {
      mapPaths: worldFeatures.map((f) => ({
        feature: f,
        d: pathGen(f) ?? '',
        country: COUNTRY_BY_NUMERIC.get(f.isoNumeric),
      })),
      microstateMarkers: markers,
      resultBounds: computedBounds,
    };
  }, [worldFeatures, puzzle.target, puzzle.neighbors]);

  const guessedSet = useMemo(
    () => new Set([puzzle.target.iso2, ...foundIso2s, ...wrongIso2s]),
    [puzzle.target.iso2, foundIso2s, wrongIso2s]
  );

  const options = useMemo<FuzzyOption<CountryData>[]>(
    () =>
      COUNTRIES.filter((c) => c.iso2 !== puzzle.target.iso2).map((c) => ({
        id: c.iso2,
        label: lang === 'nl' ? c.nameNl : c.nameEn,
        secondary: formatContinent(c.continent, lang),
        searchTerms: [c.nameEn, c.nameNl, c.iso2, ...c.aliases],
        value: c,
      })),
    [lang, puzzle.target.iso2]
  );

  const finishAndEmit = (nextFound: string[], nextWrong: string[]) => {
    const finalScore = scoreNeighborRush(
      nextFound.length,
      puzzle.neighbors.length,
      nextWrong.length
    );
    const blocks = puzzle.neighbors
      .map((iso) => (nextFound.includes(iso) ? (colorblind ? '🟦' : '🟩') : '⬜'))
      .join('');
    onComplete?.(finalScore, 1000, [
      `${nextFound.length}/${puzzle.neighbors.length} ${lang === 'nl' ? 'buurlanden' : 'neighbors'} · ${nextWrong.length} ${lang === 'nl' ? 'fouten' : 'mistakes'}`,
      blocks,
    ]);
  };

  const submitCountry = (country: CountryData) => {
    if (done || guessedSet.has(country.iso2)) return;

    if (neighborSet.has(country.iso2)) {
      playSuccess(soundEnabled);
      recordCountryMastery(country.iso2, 'neighborrush');
      const nextFound = [...foundIso2s, country.iso2];
      setFoundIso2s(nextFound);
      if (nextFound.length === puzzle.neighbors.length) {
        recordCountryMastery(puzzle.target.iso2, 'neighborrush');
        finishAndEmit(nextFound, wrongIso2s);
      }
    } else {
      playMiss(soundEnabled);
      const nextWrong = [...wrongIso2s, country.iso2];
      setWrongIso2s(nextWrong);
      if (nextWrong.length >= puzzle.maxMistakes) {
        finishAndEmit(foundIso2s, nextWrong);
      }
    }
  };

  const handleGiveUp = () => {
    if (done) return;
    setGaveUp(true);
    finishAndEmit(foundIso2s, wrongIso2s);
  };

  const targetName = lang === 'nl' ? puzzle.target.nameNl : puzzle.target.nameEn;
  const finalScore = scoreNeighborRush(
    foundIso2s.length,
    puzzle.neighbors.length,
    wrongIso2s.length
  );

  const spoilerFreeRows = [
    `${foundIso2s.length}/${puzzle.neighbors.length} ${lang === 'nl' ? 'buurlanden' : 'neighbors'} · ${wrongIso2s.length} ${lang === 'nl' ? 'fouten' : 'mistakes'}`,
    puzzle.neighbors
      .map((iso) => (foundIso2s.includes(iso) ? (colorblind ? '🟦' : '🟩') : '⬜'))
      .join(''),
  ];

  const summary: GameResultSummary | null = done
    ? {
        score: finalScore,
        maxScore: 1000,
        headline: allFound
          ? lang === 'nl'
            ? `Alle buurlanden van ${targetName} gevonden!`
            : `All neighbors of ${targetName} found!`
          : lang === 'nl'
            ? `${foundIso2s.length} van ${puzzle.neighbors.length} buurlanden gevonden`
            : `Found ${foundIso2s.length} of ${puzzle.neighbors.length} neighbors`,
        subline: `${lang === 'nl' ? 'Buurlanden' : 'Borders'}: ${puzzle.neighbors
          .map((iso) => {
            const c = COUNTRY_BY_ISO2.get(iso);
            return c ? (lang === 'nl' ? c.nameNl : c.nameEn) : iso;
          })
          .join(', ')}`,
        emojiPreviewRows: spoilerFreeRows,
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Buurlanden Race' : 'Neighbor Rush',
          dateLabel: modeLabel,
          score: finalScore,
          maxScore: 1000,
          rows: spoilerFreeRows,
          url: getGameShareUrl('neighborrush'),
        }),
      }
    : null;

  const foundColor = colorblind ? '#0072B2' : '#0D9488';
  const wrongColor = colorblind ? '#E69F00' : '#FCA5A5';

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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Zoomable Border Region Map */}
        <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EC] bg-white px-5 py-3.5 dark:border-[#243247] dark:bg-[#111B2E]">
            <div>
              <div className="text-[11px] font-medium text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Noem alle buurlanden van' : 'Name every neighbor of'}
              </div>
              <div className="flex items-center gap-2">
                <span className="h-4 w-6 overflow-hidden rounded-[2px] border border-black/10">
                  <SvgFlag iso2={puzzle.target.iso2} title={targetName} />
                </span>
                <h2 className="font-display text-xl font-bold text-[#003082] dark:text-[#93C5FD]">{targetName}</h2>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
              <span className="font-bold text-[#0F1B2D] dark:text-white">
                {foundIso2s.length} / {puzzle.neighbors.length}
              </span>
              {puzzle.microstateNeighborCount > 0 && (
                <>
                  <span className="text-[#64748B] dark:text-[#475569]">·</span>
                  <span className="font-sans text-[11px] font-medium text-[#003082] dark:text-[#93C5FD]">
                    {lang === 'nl'
                      ? `incl. ${puzzle.microstateNeighborCount} ${puzzle.microstateNeighborCount === 1 ? 'microstaat' : 'microstaten'}`
                      : `incl. ${puzzle.microstateNeighborCount} ${puzzle.microstateNeighborCount === 1 ? 'microstate' : 'microstates'}`}
                  </span>
                </>
              )}
              <span className="text-[#64748B] dark:text-[#475569]">·</span>
              <span
                className={`font-semibold ${
                  wrongIso2s.length > 0
                    ? 'text-[#DC2626] dark:text-[#F87171]'
                    : 'text-[#526075] dark:text-[#94A3B8]'
                }`}
              >
                {lang === 'nl' ? 'Fouten' : 'Mistakes'}: {wrongIso2s.length}/{puzzle.maxMistakes}
              </span>
            </div>
          </div>

          <ZoomableSvgMap
            width={680}
            height={370}
            svgClassName="h-[300px] w-full sm:h-[370px]"
            ariaLabel={`Neighbor rush map centered on ${targetName}`}
            lang={lang}
            maxScale={14}
            resetKey={`${seed}-${region}`}
            focusBounds={done ? resultBounds : null}
            focusKey={done ? `${seed}-${region}-done` : null}
            focusPadding={44}
            focusMaxScale={4.5}
            focusLabel={lang === 'nl' ? 'Zoom in op buurlanden' : 'Zoom to borders'}
            enableDoubleClickZoom={done}
            testId="neighborrush-map"
          >
            {({ scale }) => (
              <>
                {mapPaths.map(({ feature, d, country }) => {
                  const iso = country?.iso2;
                  let fill: string | undefined;
                  let extraClass = 'fill-white dark:fill-[#1A2940]';
                  const isHighlighted =
                    iso === puzzle.target.iso2 ||
                    (iso ? foundIso2s.includes(iso) : false) ||
                    (iso ? wrongIso2s.includes(iso) : false) ||
                    (done && iso ? neighborSet.has(iso) : false);
                  if (iso === puzzle.target.iso2) {
                    extraClass = 'fill-[#003082] dark:fill-[#3B82F6]';
                  } else if (iso && foundIso2s.includes(iso)) {
                    fill = foundColor;
                    extraClass = '';
                  } else if (iso && wrongIso2s.includes(iso)) {
                    fill = wrongColor;
                    extraClass = '';
                  } else if (done && iso && neighborSet.has(iso)) {
                    fill = '#93C5FD';
                    extraClass = '';
                  }

                  const revealHoverName = Boolean(
                    country && (done || guessedSet.has(country.iso2))
                  );
                  return (
                    <path
                      key={feature.featureKey}
                      d={d}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeWidth={isHighlighted ? 1.15 : 0.8}
                      className={`stroke-[#8CA0B8] dark:stroke-[#3B506B] ${extraClass}`}
                      onMouseEnter={() => {
                        if (country && revealHoverName) {
                          setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                        } else {
                          setHoveredName(null);
                        }
                      }}
                      onMouseLeave={() => setHoveredName(null)}
                    />
                  );
                })}
                {microstateMarkers.map(({ country, x, y }) => {
                  const iso = country.iso2;
                  let fill: string | undefined;
                  let extraClass = 'fill-white dark:fill-[#2B3E5A]';
                  if (iso === puzzle.target.iso2) {
                    extraClass = 'fill-[#003082] dark:fill-[#3B82F6]';
                  } else if (foundIso2s.includes(iso)) {
                    fill = foundColor;
                    extraClass = '';
                  } else if (wrongIso2s.includes(iso)) {
                    fill = wrongColor;
                    extraClass = '';
                  } else if (done && neighborSet.has(iso)) {
                    fill = '#93C5FD';
                    extraClass = '';
                  }
                  const revealHoverName = done || guessedSet.has(iso);
                  return (
                    <circle
                      key={`ms-${iso}`}
                      cx={x}
                      cy={y}
                      r={3.8 / Math.pow(scale, 0.72)}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={1.1}
                      className={`stroke-[#0F1B2D] dark:stroke-[#E2E8F0] ${extraClass}`}
                      onMouseEnter={() => {
                        if (revealHoverName) {
                          setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                        } else {
                          setHoveredName(null);
                        }
                      }}
                      onMouseLeave={() => setHoveredName(null)}
                    />
                  );
                })}
              </>
            )}
          </ZoomableSvgMap>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-4 py-2 text-xs text-[#526075] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#003082] dark:bg-[#3B82F6]" />
                <span>{targetName}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: foundColor }} />
                <span>{lang === 'nl' ? 'Gevonden' : 'Found'}</span>
              </span>
            </div>
            <span className="font-medium text-[#003082] dark:text-[#93C5FD]">
              {hoveredName
                ? hoveredName
                : lang === 'nl'
                  ? 'Scroll om te zoomen · typ elk buurland'
                  : 'Scroll to zoom · type each neighbor'}
            </span>
          </div>
        </div>

        {/* Input + Neighbor Checklist */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-5">
          <div>
            <FuzzySearchInput
              options={options}
              onSelect={(opt) => submitCountry(opt.value)}
              excludeIds={guessedSet}
              disabled={done}
              placeholder={t.guessPlaceholderCountry}
              submitLabel={t.submitGuess}
              ariaLabel="Guess bordering country"
            />

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {puzzle.neighbors.map((iso, idx) => {
                const isFound = foundIso2s.includes(iso);
                const c = COUNTRY_BY_ISO2.get(iso);
                const label = c ? (lang === 'nl' ? c.nameNl : c.nameEn) : iso;
                return (
                  <div
                    key={iso}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                      isFound
                        ? 'border-[#0D9488]/40 bg-[#ECFDF5] font-semibold text-[#0F1B2D] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29] dark:text-[#5EEAD4]'
                        : done
                          ? 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E3A8A] dark:border-[#3B82F6]/40 dark:bg-[#1E3A5F]/50 dark:text-[#93C5FD]'
                          : 'border-dashed border-[#DCE3EC] bg-[#F7F8FA] text-[#94A3B8] dark:border-[#243247] dark:bg-[#151F32] dark:text-[#64748B]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {isFound ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: foundColor }} />
                      ) : (
                        <span className="font-mono text-xs">{idx + 1}.</span>
                      )}
                      {(isFound || done) && c && (
                        <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-black/10">
                          <SvgFlag iso2={c.iso2} title={label} />
                        </span>
                      )}
                      <span className="truncate">{isFound || done ? label : '???'}</span>
                    </span>
                  </div>
                );
              })}
            </div>

            {wrongIso2s.length > 0 && (
              <div className="mt-4 border-t border-[#EDF1F6] pt-3 dark:border-[#243247]">
                <div className="mb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Geen buurland:' : 'Not a neighbor:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {wrongIso2s.map((iso) => {
                    const c = COUNTRY_BY_ISO2.get(iso);
                    return (
                      <span
                        key={iso}
                        className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-xs font-medium text-[#B91C1C] dark:border-[#F87171]/40 dark:bg-[#2A1215] dark:text-[#FCA5A5]"
                      >
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        {c ? (lang === 'nl' ? c.nameNl : c.nameEn) : iso}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {!done && (
            <div className="mt-5 border-t border-[#EDF1F6] pt-3 dark:border-[#243247]">
              <button
                type="button"
                onClick={handleGiveUp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:text-[#F87171]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Opgeven & antwoorden tonen' : 'Give up & reveal borders'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
};
