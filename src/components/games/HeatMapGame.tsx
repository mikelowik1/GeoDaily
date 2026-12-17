import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { Flag } from 'lucide-react';
import { COUNTRIES, COUNTRY_BY_NUMERIC, CountryData, getCountryAreaKm2 } from '../../data/countries';
import { GAMES_CATALOG, Lang, UI_TEXT, formatContinent } from '../../data/i18n';
import {
  CountryGuessFeedback,
  RegionFilter,
  buildEmojiShareCard,
  evaluateCountryGuess,
  getHeatMapColor,
  pickCountryForGame,
} from '../../engine/gameLogic';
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

interface HeatMapGameProps {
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
}

export const HeatMapGame: React.FC<HeatMapGameProps> = ({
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
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'heatmap')!;
  const target = useMemo(
    () => pickCountryForGame('heatmap', seed, region),
    [seed, region]
  );

  const [guesses, setGuesses] = useState<CountryGuessFeedback[]>([]);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  const solved = guesses.some((g) => g.isCorrect);
  const done = solved || gaveUp;
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const { paths, microstateMarkers, targetBounds, targetPt } = useMemo(() => {
    const proj =
      region === 'Europe'
        ? geoNaturalEarth1().center([14, 53]).scale(680).translate([430, 220])
        : geoNaturalEarth1().scale(158).translate([430, 225]);
    const pathGen = geoPath(proj);
    const markers = COUNTRIES.filter(
      (c) => !hasCountryPolygon(c.isoNumeric) || getCountryAreaKm2(c.iso2) < 2500
    )
      .map((country) => {
        const pt = proj([country.lon, country.lat]);
        if (!pt) return null;
        return { country, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: CountryData; x: number; y: number } => m !== null);

    const projectedTargetPt = proj([target.lon, target.lat]);
    const targetFeat = worldFeatures.find((f) => f.isoNumeric === target.isoNumeric);
    let computedBounds: SvgBounds | null = null;
    if (targetFeat) {
      const mainland = getMainlandSilhouetteFeature(targetFeat, target.iso2);
      const [[x0, y0], [x1, y1]] = pathGen.bounds(mainland);
      if (
        Number.isFinite(x0) &&
        Number.isFinite(y0) &&
        Number.isFinite(x1) &&
        Number.isFinite(y1)
      ) {
        computedBounds = {
          minX: Math.max(0, Math.min(860, x0)),
          minY: Math.max(0, Math.min(440, y0)),
          maxX: Math.max(0, Math.min(860, x1)),
          maxY: Math.max(0, Math.min(440, y1)),
        };
      }
    }
    if (!computedBounds && projectedTargetPt) {
      computedBounds = boundsFromPoints([projectedTargetPt], 14);
    }

    return {
      paths: worldFeatures.map((f) => ({
        feature: f,
        d: pathGen(f) ?? '',
        country: COUNTRY_BY_NUMERIC.get(f.isoNumeric),
      })),
      microstateMarkers: markers,
      targetBounds: computedBounds,
      targetPt: projectedTargetPt,
    };
  }, [worldFeatures, region, target]);

  const guessMap = useMemo(
    () => new Map(guesses.map((g) => [g.guess.iso2, g])),
    [guesses]
  );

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

  const buildHeatEmojiRow = (items: CountryGuessFeedback[]) =>
    items
      .map((g) => {
        if (g.isCorrect) return '🎯';
        if (g.isNeighbor) return '🔥';
        if (g.distanceKm < 1200) return colorblind ? '🟧' : '🟥';
        if (g.distanceKm < 2800) return '🟧';
        if (g.distanceKm < 5500) return '🟨';
        return '⬜';
      })
      .join('');

  const submitCountry = (country: CountryData) => {
    if (done || guessMap.has(country.iso2)) return;
    const fb = evaluateCountryGuess(country, target);
    const next = [...guesses, fb];
    setGuesses(next);

    if (fb.isCorrect) {
      playSuccess(soundEnabled);
      recordCountryMastery(target.iso2, 'heatmap');
      const score = Math.max(200, 1000 - (next.length - 1) * 75);
      const rows = [
        `${next.length} ${lang === 'nl' ? 'gokken' : 'guesses'}`,
        buildHeatEmojiRow(next),
      ];
      onComplete?.(score, 1000, rows);
    } else {
      playMiss(soundEnabled);
    }
  };

  const handleGiveUp = () => {
    if (done) return;
    setGaveUp(true);
    const rows = [
      `${guesses.length} ${lang === 'nl' ? 'gokken (opgegeven)' : 'guesses (revealed)'}`,
      buildHeatEmojiRow(guesses) || '⬜',
    ];
    onComplete?.(0, 1000, rows);
  };

  const sortedGuesses = useMemo(
    () =>
      [...guesses].sort((a, b) => {
        if (a.isCorrect !== b.isCorrect) return a.isCorrect ? -1 : 1;
        if (a.isNeighbor !== b.isNeighbor) return a.isNeighbor ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      }),
    [guesses]
  );

  const score = solved ? Math.max(200, 1000 - (guesses.length - 1) * 75) : 0;
  const targetName = lang === 'nl' ? target.nameNl : target.nameEn;

  const shareRows = [
    solved
      ? `${guesses.length} ${lang === 'nl' ? 'gokken' : 'guesses'}`
      : `${guesses.length} ${lang === 'nl' ? 'gokken (opgegeven)' : 'guesses (revealed)'}`,
    buildHeatEmojiRow(guesses) || '⬜',
  ];

  const summary: GameResultSummary | null = done
    ? {
        score,
        maxScore: 1000,
        headline: solved
          ? `${targetName}!`
          : lang === 'nl'
            ? `Het was ${targetName}`
            : `It was ${targetName}`,
        subline: solved
          ? lang === 'nl'
            ? `Gevonden op de warmtekaart in ${guesses.length} gokken.`
            : `Located on the heat map in ${guesses.length} guesses.`
          : lang === 'nl'
            ? `Hoofdstad: ${target.capitalNl} · Continent: ${formatContinent(target.continent, lang)}`
            : `Capital: ${target.capitalEn} · Continent: ${formatContinent(target.continent, lang)}`,
        emojiPreviewRows: shareRows,
        shareText: buildEmojiShareCard({
          gameName: `${lang === 'nl' ? 'Warmtekaart' : 'Heat Map'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
          dateLabel: modeLabel,
          score,
          maxScore: 1000,
          rows: shareRows,
          url: getGameShareUrl('heatmap'),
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
      hardMode={hardMode}
      hardModeLocked={guesses.length > 0}
      onToggleHardMode={onToggleHardMode}
    >
      <div className="space-y-5">
        {/* Interactive Vector World Heat Map */}
        <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={860}
            height={440}
            svgClassName="h-[300px] w-full sm:h-[410px]"
            ariaLabel="Interactive world heat map"
            lang={lang}
            maxScale={16}
            resetKey={`${seed}-${region}`}
            focusBounds={done ? targetBounds : null}
            focusKey={done ? `${seed}-${region}-${target.iso2}` : null}
            focusPadding={64}
            focusMaxScale={7}
            focusLabel={
              lang === 'nl' ? `Zoom in op ${targetName}` : `Zoom to ${targetName}`
            }
            enableDoubleClickZoom={done}
            testId="heatmap-map"
          >
            {({ scale, shouldSuppressClick }) => {
              const markerFactor = 1 / Math.pow(scale, 0.72);
              const isSmallTarget = getCountryAreaKm2(target.iso2) < 45000;
              const targetColor = colorblind ? '#0072B2' : '#0D9488';
              const labelText = targetName;
              const labelW = Math.max(44, labelText.length * 6.4 + 16) * markerFactor;
              const labelH = 19 * markerFactor;
              return (
                <>
                  {paths.map(({ feature, d, country }) => {
                    const fb = country ? guessMap.get(country.iso2) : undefined;
                    const isRevealedTarget = gaveUp && country?.iso2 === target.iso2;
                    const fill = isRevealedTarget
                      ? targetColor
                      : fb
                        ? getHeatMapColor(fb.distanceKm, fb.isCorrect, colorblind, fb.isNeighbor)
                            .fill
                        : undefined;
                    return (
                      <path
                        key={feature.featureKey}
                        d={d}
                        fill={fill}
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                        strokeWidth={fb || isRevealedTarget ? 1.15 : 0.75}
                        className={`stroke-[#8CA0B8] dark:stroke-[#3B506B] ${
                          !fb && !isRevealedTarget ? 'fill-white dark:fill-[#1A2940]' : ''
                        } ${country && !done ? 'cursor-pointer transition-opacity hover:opacity-80' : ''}`}
                        onMouseEnter={() => {
                          if (country && (!hardMode || done || Boolean(fb))) {
                            setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                          } else {
                            setHoveredName(null);
                          }
                        }}
                        onMouseLeave={() => setHoveredName(null)}
                        onClick={() => {
                          if (shouldSuppressClick()) return;
                          if (country && !done) submitCountry(country);
                        }}
                      />
                    );
                  })}
                  {/* Clickable microstate markers so tiny nations remain easy to spot & click on 50m world map */}
                  {microstateMarkers.map(({ country, x, y }) => {
                    const fb = guessMap.get(country.iso2);
                    const isRevealedTarget = gaveUp && country.iso2 === target.iso2;
                    const fill = isRevealedTarget
                      ? targetColor
                      : fb
                        ? getHeatMapColor(fb.distanceKm, fb.isCorrect, colorblind, fb.isNeighbor)
                            .fill
                        : undefined;
                    const r = (fb || isRevealedTarget ? 4.2 : 3.0) * markerFactor;
                    return (
                      <circle
                        key={`ms-${country.iso2}`}
                        cx={x}
                        cy={y}
                        r={r}
                        fill={fill}
                        vectorEffect="non-scaling-stroke"
                        strokeWidth={1.1}
                        className={`stroke-[#0F1B2D] dark:stroke-[#E2E8F0] ${
                          !fb && !isRevealedTarget ? 'fill-white dark:fill-[#2B3E5A]' : ''
                        } ${!done ? 'cursor-pointer transition-opacity hover:opacity-85' : ''}`}
                        onMouseEnter={() => {
                          if (!hardMode || done || Boolean(fb)) {
                            setHoveredName(lang === 'nl' ? country.nameNl : country.nameEn);
                          } else {
                            setHoveredName(null);
                          }
                        }}
                        onMouseLeave={() => setHoveredName(null)}
                        onClick={() => {
                          if (shouldSuppressClick()) return;
                          if (!done) submitCountry(country);
                        }}
                      />
                    );
                  })}
                  {/* Highlight ring & crisp name tag when the target is revealed */}
                  {done && targetPt && (
                    <g
                      transform={`translate(${targetPt[0]}, ${targetPt[1]})`}
                      className="pointer-events-none"
                    >
                      {isSmallTarget && (
                        <>
                          <circle
                            r={12 * markerFactor}
                            fill={targetColor}
                            opacity="0.24"
                          />
                          <circle
                            r={6.5 * markerFactor}
                            fill="none"
                            stroke={targetColor}
                            vectorEffect="non-scaling-stroke"
                            strokeWidth={2}
                          />
                        </>
                      )}
                      <g transform={`translate(0, ${-(isSmallTarget ? 18 : 12) * markerFactor})`}>
                        <rect
                          x={-labelW / 2}
                          y={-labelH / 2}
                          width={labelW}
                          height={labelH}
                          rx={5 * markerFactor}
                          fill="#0F1B2D"
                          fillOpacity="0.92"
                          stroke="#FFFFFF"
                          vectorEffect="non-scaling-stroke"
                          strokeWidth={1}
                        />
                        <text
                          y={3.2 * markerFactor}
                          textAnchor="middle"
                          fontSize={10 * markerFactor}
                          fontWeight="700"
                          fill="#FFFFFF"
                        >
                          {labelText}
                        </text>
                      </g>
                    </g>
                  )}
                </>
              );
            }}
          </ZoomableSvgMap>

          {/* Subtle legend + hover readout */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3EC] bg-white px-4 py-2.5 text-xs text-[#526075] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium text-[#0F1B2D] dark:text-white">
                {lang === 'nl' ? 'Temperatuur:' : 'Heat scale:'}
              </span>
              {[
                { km: 10000, isNeighbor: false, label: lang === 'nl' ? 'Koud' : 'Cold' },
                { km: 4000, isNeighbor: false, label: lang === 'nl' ? 'Lauw' : 'Warm' },
                { km: 1800, isNeighbor: false, label: lang === 'nl' ? 'Heet' : 'Hot' },
                { km: 600, isNeighbor: false, label: lang === 'nl' ? 'Bloedheet' : 'Scorching' },
                { km: 0, isNeighbor: true, label: lang === 'nl' ? 'Buurland' : 'Neighbouring' },
              ].map((s) => (
                <span key={s.label} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-sm border border-[#CBD5E1] dark:border-[#334155]"
                    style={{
                      backgroundColor: getHeatMapColor(s.km, false, colorblind, s.isNeighbor).fill,
                    }}
                  />
                  <span>{s.label}</span>
                </span>
              ))}
            </div>
            <span className="font-medium text-[#003082] dark:text-[#93C5FD]">
              {hoveredName
                ? `${lang === 'nl' ? 'Klik om te raden' : 'Click to guess'}: ${hoveredName}`
                : hardMode && !done
                  ? lang === 'nl'
                    ? 'Moeilijke modus · namen verborgen · klik of typ'
                    : 'Hard Mode · names hidden · click or type'
                  : lang === 'nl'
                    ? 'Scroll om te zoomen · klik een land of typ'
                    : 'Scroll to zoom · click a country or type'}
            </span>
          </div>
        </div>

        {/* Search + Closest Guesses Ranked List */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              <span>
                {lang === 'nl' ? 'Aantal gokken' : 'Guesses made'}:{' '}
                <span className="font-mono font-semibold text-[#0F1B2D] tabular-nums dark:text-white">
                  {guesses.length}
                </span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Par: 6 gokken' : 'Par: 6 guesses'}
              </span>
            </div>
            <FuzzySearchInput
              options={options}
              onSelect={(opt) => submitCountry(opt.value)}
              excludeIds={new Set(guesses.map((g) => g.guess.iso2))}
              disabled={done}
              placeholder={t.guessPlaceholderCountry}
              submitLabel={t.submitGuess}
              ariaLabel="Guess country on heat map"
            />
            {!done && guesses.length >= 3 && (
              <div className="mt-4 border-t border-[#EDF1F6] pt-3 dark:border-[#243247]">
                <button
                  type="button"
                  onClick={handleGiveUp}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:text-[#F87171]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Opgeven & land tonen' : 'Give up & reveal country'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E] lg:col-span-7">
            <div className="mb-3 text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Dichtstbijzijnde gokken' : 'Closest Guesses'}
            </div>
            {sortedGuesses.length === 0 ? (
              <p className="text-sm text-[#7C8BA1] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Nog geen landen geraden. Begin door op een land te klikken of er een in te typen.'
                  : 'No countries guessed yet. Click any country on the map or type one to start.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sortedGuesses.slice(0, 8).map((g) => {
                  const heat = getHeatMapColor(g.distanceKm, g.isCorrect, colorblind, g.isNeighbor);
                  return (
                    <div
                      key={g.guess.iso2}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-2 text-sm dark:border-[#243247] dark:bg-[#151F32]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#0F1B2D]/15 dark:border-white/15"
                          style={{ backgroundColor: heat.fill }}
                        />
                        <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] border border-black/10">
                          <SvgFlag iso2={g.guess.iso2} title={g.guess.nameEn} />
                        </span>
                        <span className="truncate font-medium text-[#0F1B2D] dark:text-white">
                          {lang === 'nl' ? g.guess.nameNl : g.guess.nameEn}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs tabular-nums ${
                          g.isCorrect
                            ? 'font-semibold text-[#0D9488] dark:text-[#5EEAD4]'
                            : g.isNeighbor
                              ? colorblind
                                ? 'font-semibold text-[#9A3412] dark:text-[#FDBA74]'
                                : 'font-semibold text-[#991B1B] dark:text-[#FCA5A5]'
                              : 'text-[#526075] dark:text-[#CBD5E1]'
                        }`}
                      >
                        {g.isCorrect
                          ? lang === 'nl'
                            ? 'Gevonden!'
                            : 'Found!'
                          : g.isNeighbor
                            ? lang === 'nl'
                              ? 'Buurland'
                              : 'Neighbouring'
                            : `${g.distanceKm.toLocaleString()} km · ${lang === 'nl' ? heat.labelNl : heat.labelEn}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </GameShell>
  );
};
