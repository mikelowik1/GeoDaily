import React, { useMemo, useState } from 'react';
import { geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, MapPin } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generatePinpointerCities,
  scorePinpointDistance,
} from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { getWorldFeatures } from '../../utils/worldGeo';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';

interface MapPinpointerGameProps {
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
  }) => void;
}

interface PinRoundResult {
  cityName: string;
  pinLat: number;
  pinLon: number;
  distanceKm: number;
  score: number;
}

export const MapPinpointerGame: React.FC<MapPinpointerGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'pinpointer')!;

  const cities = useMemo(
    () => generatePinpointerCities(seed, singleRoundMode ? 1 : 5, region),
    [seed, singleRoundMode, region]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null); // [lon, lat]
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<PinRoundResult[]>([]);
  const [finished, setFinished] = useState(false);

  const currentCity = cities[roundIdx];
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const projection = useMemo(() => {
    if (region === 'Europe') {
      return geoNaturalEarth1().center([14, 53]).scale(680).translate([430, 220]);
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

  const handleMapClick = (mapX: number, mapY: number) => {
    if (revealed) return;
    const inverted = projection.invert?.([mapX, mapY]);
    if (inverted && Number.isFinite(inverted[0]) && Number.isFinite(inverted[1])) {
      setPinCoords([inverted[0], inverted[1]]);
    }
  };

  const handleLockPin = () => {
    if (!pinCoords || revealed) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, currentCity.lat, currentCity.lon);
    const score = scorePinpointDistance(distanceKm, region);

    if (score >= 650) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);

    if (singleRoundMode && onMultiplayerSubmit) {
      onMultiplayerSubmit({ pinLat, pinLon, distanceKm, score });
      return;
    }

    const entry: PinRoundResult = {
      cityName: lang === 'nl' ? currentCity.nameNl : currentCity.nameEn,
      pinLat,
      pinLon,
      distanceKm,
      score,
    };
    const next = [...results, entry];
    setResults(next);

    if (roundIdx === cities.length - 1) {
      setFinished(true);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = cities.length * 1000;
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
    setRevealed(false);
  };

  useGameHotkeys({
    enabled: !finished,
    onEnter: () => {
      if (!revealed && pinCoords) handleLockPin();
      else if (revealed && !singleRoundMode && !finished) handleNext();
    },
  });

  // Geodesic great-circle arc path between pin and true city
  const geodesicPath = useMemo(() => {
    if (!revealed || !pinCoords) return '';
    const interp = geoInterpolate(pinCoords, [currentCity.lon, currentCity.lat]);
    const pts: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const p = projection(interp(i / 32));
      if (p) pts.push(`${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  }, [revealed, pinCoords, currentCity, projection]);

  const projectedPin = pinCoords ? projection(pinCoords) : null;
  const projectedTarget = projection([currentCity.lon, currentCity.lat]);

  const currentDistance = pinCoords
    ? haversineKm(pinCoords[1], pinCoords[0], currentCity.lat, currentCity.lon)
    : 0;
  const currentRoundScore = pinCoords ? scorePinpointDistance(currentDistance, region) : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = cities.length * 1000;

  const summary: GameResultSummary | null =
    finished && !singleRoundMode
      ? {
          score: totalScore,
          maxScore,
          headline:
            totalScore >= 3800
              ? lang === 'nl'
                ? 'Scherpe Cartograaf!'
                : 'Pinpoint Cartographer!'
              : lang === 'nl'
                ? '5 Steden Gelokaliseerd'
                : '5 Cities Pinpointed',
          subline:
            lang === 'nl'
              ? `Totale score ${totalScore} van ${maxScore} punten.`
              : `Total score ${totalScore} out of ${maxScore} points.`,
          emojiPreviewRows: results.map((r, i) => {
            const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
            return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km`;
          }),
          shareText: buildEmojiShareCard({
            gameName: lang === 'nl' ? 'Kaartprikker' : 'Map Pinpointer',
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

  const body = (
    <div className="space-y-4">
      {/* Target City Prompt Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243247] dark:bg-[#111B2E]">
        <div>
          <div className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            {t.roundOf} {roundIdx + 1} / {cities.length} ·{' '}
            {lang === 'nl' ? 'Klik op de kaart om je pin te plaatsen' : 'Click the map to drop your pin'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <h2 className="font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
              {lang === 'nl' ? currentCity.nameNl : currentCity.nameEn}
            </h2>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? currentCity.countryNl : currentCity.countryEn}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!singleRoundMode && (
            <div className="text-right">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
              <div className="font-mono text-lg font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {totalScore}
              </div>
            </div>
          )}

          {!revealed ? (
            <button
              type="button"
              disabled={!pinCoords}
              onClick={handleLockPin}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Bevestig Pin' : 'Lock Pin'}</span>
            </button>
          ) : (
            !singleRoundMode &&
            !finished && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <span>{t.nextRound}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Label-Free World Map Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243247] dark:bg-[#0F1E33]">
        <ZoomableSvgMap
          width={860}
          height={440}
          svgClassName="h-[320px] w-full sm:h-[430px]"
          ariaLabel="Label-free world map for dropping city pins"
          lang={lang}
          maxScale={12}
          resetKey={`${seed}-${region}-${roundIdx}`}
          cursorClass={revealed ? 'cursor-default' : 'cursor-crosshair'}
          testId="pinpointer-map"
          onMapClick={handleMapClick}
        >
          {({ scale }) => {
            const strokeFactor = 1 / Math.pow(scale, 0.7);
            const markerFactor = 1 / Math.pow(scale, 0.75);
            return (
              <>
                {/* Country Polygons (Label-free) */}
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
                      strokeWidth={2.5 * markerFactor}
                    />
                  </g>
                )}

                {/* True City Marker on Reveal */}
                {revealed && projectedTarget && (
                  <g transform={`translate(${projectedTarget[0]}, ${projectedTarget[1]})`}>
                    <circle r={11 * markerFactor} fill={targetPinColor} opacity="0.25" />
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243247] dark:bg-[#111B2E]">
            <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
              {lang === 'nl' ? 'Afstand tot werkelijke stad:' : 'Distance to true city:'}{' '}
              <strong className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {currentDistance.toLocaleString()} km
              </strong>
            </span>
            <span className="font-mono font-bold text-[#0D9488] tabular-nums dark:text-[#5EEAD4]">
              +{currentRoundScore} pts
            </span>
          </div>
        )}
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
    >
      {body}
    </GameShell>
  );
};
