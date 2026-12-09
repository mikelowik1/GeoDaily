import React, { useMemo, useState } from 'react';
import { geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, HelpCircle, MapPin, Mountain } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import { PhysicalCategory } from '../../data/realGeoData';
import { RegionFilter, buildEmojiShareCard } from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import {
  formatLat,
  formatLon,
  generatePhysicalAtlasRounds,
  scorePhysicalFeatureDistance,
} from '../../engine/realGeoLogic';
import { getWorldFeatures } from '../../utils/worldGeo';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';

interface PhysicalAtlasGameProps {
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
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: {
    pinLat: number;
    pinLon: number;
    distanceKm: number;
    score: number;
    label?: string;
  }) => void;
}

interface FeatureRoundResult {
  featureName: string;
  distanceKm: number;
  score: number;
}

const CATEGORY_LABELS: Record<PhysicalCategory, { en: string; nl: string }> = {
  strait: { en: 'Strait & Canal', nl: 'Zeestraat & Kanaal' },
  mountain: { en: 'Mountain & Range', nl: 'Gebergte & Top' },
  desert: { en: 'Desert', nl: 'Woestijn' },
  lake: { en: 'Lake & Sea', nl: 'Meer & Binnenzee' },
  delta: { en: 'River Delta & Basin', nl: 'Rivierdelta & Bekken' },
  trench: { en: 'Oceanic Trench', nl: 'Oceaantrog' },
};

export const PhysicalAtlasGame: React.FC<PhysicalAtlasGameProps> = ({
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
  singleRoundMode = false,
  onMultiplayerSubmit,
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'physicalatlas')!;

  const features = useMemo(
    () => generatePhysicalAtlasRounds(seed, singleRoundMode ? 1 : 5, region),
    [seed, region, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<FeatureRoundResult[]>([]);
  const [finished, setFinished] = useState(false);

  const current = features[roundIdx];
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const projection = useMemo(() => {
    if (region === 'Europe') {
      return geoNaturalEarth1().center([14, 52]).scale(640).translate([430, 220]);
    }
    return geoNaturalEarth1().scale(158).translate([430, 225]);
  }, [region]);

  const mapPaths = useMemo(() => {
    const pathGen = geoPath(projection);
    return worldFeatures.map((f) => ({
      id: f.featureKey,
      d: pathGen(f) ?? '',
    }));
  }, [worldFeatures, projection]);

  const buildParallel = (lat: number): string => {
    const pts: string[] = [];
    for (let lon = -179; lon <= 179; lon += 5) {
      const p = projection([lon, lat]);
      if (p) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const equatorLine = useMemo(() => buildParallel(0), [projection]);
  const tropicNLine = useMemo(() => buildParallel(23.44), [projection]);
  const tropicSLine = useMemo(() => buildParallel(-23.44), [projection]);

  const handleMapClick = (mapX: number, mapY: number) => {
    if (revealed) return;
    const inverted = projection.invert?.([mapX, mapY]);
    if (inverted && Number.isFinite(inverted[0]) && Number.isFinite(inverted[1])) {
      setPinCoords([inverted[0], inverted[1]]);
    }
  };

  const handleLockPin = () => {
    if (!pinCoords || revealed || !current) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, current.lat, current.lon);
    const score = scorePhysicalFeatureDistance(distanceKm, region, hintUsed);

    if (score >= 650) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const entry: FeatureRoundResult = {
      featureName: lang === 'nl' ? current.nameNl : current.nameEn,
      distanceKm,
      score,
    };
    const next = [...results, entry];
    setResults(next);

    if (singleRoundMode) {
      onMultiplayerSubmit?.({
        pinLat,
        pinLon,
        distanceKm,
        score,
        label: lang === 'nl' ? current.nameNl : current.nameEn,
      });
      return;
    }

    if (roundIdx === features.length - 1) {
      setFinished(true);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = features.length * 1000;
      const emojiRows = next.map((r, i) => {
        const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
        return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km (${r.score})`;
      });
      onComplete?.(total, max, emojiRows);
    }
  };

  const handleNext = () => {
    setRoundIdx((i) => i + 1);
    setPinCoords(null);
    setHintUsed(false);
    setRevealed(false);
  };

  useGameHotkeys({
    enabled: !finished,
    onHint: !hintUsed && !revealed ? () => setHintUsed(true) : undefined,
    onEnter: !revealed
      ? pinCoords
        ? handleLockPin
        : undefined
      : !singleRoundMode && roundIdx < features.length - 1
        ? handleNext
        : undefined,
  });

  const geodesicPath = useMemo(() => {
    if (!revealed || !pinCoords || !current) return '';
    const interp = geoInterpolate(pinCoords, [current.lon, current.lat]);
    const pts: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const p = projection(interp(i / 32));
      if (p) pts.push(`${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  }, [revealed, pinCoords, current, projection]);

  const projectedPin = pinCoords ? projection(pinCoords) : null;
  const projectedTarget = current ? projection([current.lon, current.lat]) : null;

  const currentDistance =
    pinCoords && current
      ? haversineKm(pinCoords[1], pinCoords[0], current.lat, current.lon)
      : 0;
  const currentRoundScore = pinCoords
    ? scorePhysicalFeatureDistance(currentDistance, region, hintUsed)
    : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = features.length * 1000;

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 3800
            ? lang === 'nl'
              ? 'Fysisch Geograaf!'
              : 'Physical Geography Ace!'
            : lang === 'nl'
              ? '5 Natuurfenomenen Geprikt'
              : '5 Physical Features Located',
        subline:
          lang === 'nl'
            ? `Totale score ${totalScore} van ${maxScore} punten.`
            : `Total score ${totalScore} out of ${maxScore} points.`,
        emojiPreviewRows: results.map((r, i) => {
          const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
          return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km`;
        }),
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Fysische Atlas' : 'Physical Atlas',
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: results.map((r, i) => {
            const icon =
              r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
            return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km`;
          }),
        }),
      }
    : null;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  if (!current) return null;

  const catLabel = CATEGORY_LABELS[current.category][lang];

  const content = (
    <div className="space-y-4">
      {/* Prompt Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <Mountain className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span>
              {t.roundOf} {roundIdx + 1} / {features.length}
            </span>
            <span className="rounded-md bg-[#EEF3FA] px-2 py-0.5 font-semibold text-[#003082] dark:bg-[#1E2E4A] dark:text-[#FFC917]">
              {catLabel}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
            {lang === 'nl' ? current.nameNl : current.nameEn}
          </h2>
          <div className="mt-1.5">
            {!hintUsed && !revealed ? (
              <button
                type="button"
                onClick={() => setHintUsed(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#003082] hover:text-[#003082] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Toon fysische hint (-100 pt)'
                    : 'Show physical clue (-100 pts)'}
                </span>
              </button>
            ) : (
              <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                {lang === 'nl' ? current.hintNl : current.hintEn}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!singleRoundMode && (
            <div className="text-right">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
              <div className="font-mono text-lg font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                {totalScore}
              </div>
            </div>
          )}

          {!revealed ? (
            <button
              type="button"
              disabled={!pinCoords}
              onClick={handleLockPin}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Bevestig Pin' : 'Lock Pin'}</span>
            </button>
          ) : (
            !finished &&
            !singleRoundMode && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
              >
                <span>{t.nextRound}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Zoomable Label-Free Physical World Map */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243248] dark:bg-[#0E1E36]">
        <ZoomableSvgMap
          width={860}
          height={440}
          svgClassName="h-[320px] w-full sm:h-[430px]"
          ariaLabel="Label-free map for locating physical geography features"
            lang={lang}
            maxScale={12}
            resetKey={`${seed}-${region}-${roundIdx}`}
            cursorClass={revealed ? 'cursor-default' : 'cursor-crosshair'}
            testId="physicalatlas-map"
            onMapClick={handleMapClick}
          >
            {({ scale }) => {
              const strokeFactor = 1 / Math.pow(scale, 0.7);
              const markerFactor = 1 / Math.pow(scale, 0.75);
              return (
                <>
                  {/* Subtle Latitude Belts */}
                  {region !== 'Europe' && (
                    <>
                      <path
                        d={equatorLine}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={0.85 * strokeFactor}
                        strokeDasharray={`${4 * strokeFactor} ${4 * strokeFactor}`}
                        opacity="0.65"
                      />
                      <path
                        d={tropicNLine}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={0.65 * strokeFactor}
                        strokeDasharray={`${3 * strokeFactor} ${5 * strokeFactor}`}
                        opacity="0.45"
                      />
                      <path
                        d={tropicSLine}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={0.65 * strokeFactor}
                        strokeDasharray={`${3 * strokeFactor} ${5 * strokeFactor}`}
                        opacity="0.45"
                      />
                    </>
                  )}

                  {/* Base Land Polygons */}
                  {mapPaths.map((p) => (
                    <path
                      key={p.id}
                      d={p.d}
                      className="fill-[#F9FAFB] stroke-[#B6C4D4] dark:fill-[#1B2A41] dark:stroke-[#334155]"
                      strokeWidth={0.7 * strokeFactor}
                    />
                  ))}

                  {/* Geodesic Arc on Reveal */}
                  {revealed && geodesicPath && (
                    <path
                      d={geodesicPath}
                      fill="none"
                      className="stroke-[#003082] dark:stroke-[#FFC917]"
                      strokeWidth={2.5 * markerFactor}
                      strokeDasharray={`${6 * markerFactor} ${4 * markerFactor}`}
                    />
                  )}

                  {/* Player Pin */}
                  {projectedPin && (
                    <g transform={`translate(${projectedPin[0]}, ${projectedPin[1]})`}>
                      <circle
                        r={7 * markerFactor}
                        fill={userPinColor}
                        stroke="#FFFFFF"
                        strokeWidth={2.4 * markerFactor}
                      />
                    </g>
                  )}

                  {/* True Physical Feature Marker */}
                  {revealed && projectedTarget && (
                    <g transform={`translate(${projectedTarget[0]}, ${projectedTarget[1]})`}>
                      <circle r={11.5 * markerFactor} fill={targetPinColor} opacity="0.25" />
                      <circle
                        r={6.5 * markerFactor}
                        fill={targetPinColor}
                        stroke="#FFFFFF"
                        strokeWidth={2.2 * markerFactor}
                      />
                    </g>
                  )}
                </>
              );
            }}
          </ZoomableSvgMap>

          {revealed && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243248] dark:bg-[#111B2E]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? 'Afstand tot locatie:' : 'Distance to feature:'}{' '}
                  <strong className="font-mono text-[#003082] tabular-nums dark:text-[#FFC917]">
                    {currentDistance.toLocaleString()} km
                  </strong>
                </span>
                <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  ({formatLat(current.lat)}, {formatLon(current.lon)})
                </span>
              </div>
              <span
                className="font-mono font-bold tabular-nums"
                style={{ color: targetPinColor }}
              >
                +{currentRoundScore} pts
              </span>
            </div>
          )}
        </div>
      </div>
  );

  if (singleRoundMode) return content;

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
      {content}
    </GameShell>
  );
};
