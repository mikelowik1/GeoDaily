import React, { useMemo, useState } from 'react';
import { ArrowRight, HelpCircle, MapPin, TrainFront } from 'lucide-react';
import {
  NL_IJSSELMEER_COORDS,
  NL_OUTLINE_COORDS,
  NL_WADDEN_ISLANDS,
  NS_RAIL_EDGES,
  STATION_MAP,
} from '../../data/dutchStations';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  buildEmojiShareCard,
  generateDutchStationRounds,
  scoreDutchStationDistance,
} from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';

interface StationPinpointerGameProps {
  seed: string;
  modeLabel: string;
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

interface StationRoundResult {
  stationName: string;
  province: string;
  distanceKm: number;
  score: number;
}

// Tailored Netherlands bounds matching NetherlandsRailMap
const LON_MIN = 3.15;
const LON_MAX = 7.35;
const LAT_MIN = 50.68;
const LAT_MAX = 53.62;
const WIDTH = 460;
const HEIGHT = 500;

function projectNl(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * WIDTH;
  const y = HEIGHT - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * HEIGHT;
  return [x, y];
}

function invertNl(x: number, y: number): [number, number] {
  const lon = LON_MIN + (x / WIDTH) * (LON_MAX - LON_MIN);
  const lat = LAT_MIN + ((HEIGHT - y) / HEIGHT) * (LAT_MAX - LAT_MIN);
  return [lon, lat];
}

function polyToPath(coords: readonly [number, number][]): string {
  return (
    coords
      .map(([lon, lat], i) => {
        const [x, y] = projectNl(lon, lat);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

export const StationPinpointerGame: React.FC<StationPinpointerGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'stationpinpointer')!;
  const stations = useMemo(() => generateDutchStationRounds(seed, 5), [seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null); // [lon, lat]
  const [hintUsed, setHintUsed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<StationRoundResult[]>([]);
  const [finished, setFinished] = useState(false);

  const currentStation = stations[roundIdx];

  const outlinePath = useMemo(() => polyToPath(NL_OUTLINE_COORDS), []);
  const ijsselmeerPath = useMemo(() => polyToPath(NL_IJSSELMEER_COORDS), []);
  const waddenPaths = useMemo(() => NL_WADDEN_ISLANDS.map(polyToPath), []);

  const handleMapClick = (mapX: number, mapY: number) => {
    if (revealed) return;
    const [lon, lat] = invertNl(mapX, mapY);
    setPinCoords([lon, lat]);
  };

  const handleLockPin = () => {
    if (!pinCoords || revealed || !currentStation) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, currentStation.lat, currentStation.lon);
    const roundScore = scoreDutchStationDistance(distanceKm, hintUsed);

    if (roundScore >= 700) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const nextResults: StationRoundResult[] = [
      ...results,
      {
        stationName: currentStation.name,
        province: currentStation.province,
        distanceKm,
        score: roundScore,
      },
    ];
    setResults(nextResults);

    if (roundIdx === stations.length - 1) {
      setFinished(true);
      const total = nextResults.reduce((s, r) => s + r.score, 0);
      const max = stations.length * 1000;
      const rows = nextResults.map((r, i) => {
        const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
        return `R${i + 1} ${icon} ${r.stationName}: ${r.distanceKm} km (${r.score})`;
      });
      onComplete?.(total, max, rows);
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
    onEnter: () => {
      if (!revealed && pinCoords) handleLockPin();
      else if (revealed && !finished) handleNext();
    },
    onHint: () => {
      if (!revealed && !hintUsed) setHintUsed(true);
    },
  });

  const projectedPin = pinCoords ? projectNl(pinCoords[0], pinCoords[1]) : null;
  const projectedTarget = currentStation
    ? projectNl(currentStation.lon, currentStation.lat)
    : null;

  const currentDistance =
    pinCoords && currentStation
      ? haversineKm(pinCoords[1], pinCoords[0], currentStation.lat, currentStation.lon)
      : 0;
  const currentRoundScore = pinCoords
    ? scoreDutchStationDistance(currentDistance, hintUsed)
    : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = stations.length * 1000;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 3800
            ? lang === 'nl'
              ? 'NS Spoorwegkaart-Meester!'
              : 'Dutch Rail Cartographer!'
            : lang === 'nl'
              ? '5 NS-Stations Geprikt'
              : '5 NS Stations Pinpointed',
        subline:
          lang === 'nl'
            ? `Totale score: ${totalScore} van ${maxScore} punten.`
            : `Total score: ${totalScore} out of ${maxScore} points.`,
        emojiPreviewRows: results.map((r, i) => {
          const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
          return `R${i + 1} ${icon} ${r.stationName} (${r.distanceKm} km)`;
        }),
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'NS Station Prikker' : 'NS Station Pinpointer',
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: results.map((r, i) => {
            const icon =
              r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
            return `R${i + 1} ${icon} ${r.stationName}: ${r.distanceKm} km`;
          }),
        }),
      }
    : null;

  if (!currentStation) return null;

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
        {/* Zoomable Netherlands Rail Map */}
        <div className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#EAF1F8] lg:col-span-7 dark:border-[#243247] dark:bg-[#0F1E33]">
          <ZoomableSvgMap
            width={WIDTH}
            height={HEIGHT}
            svgClassName="h-[370px] w-full sm:h-[470px]"
            ariaLabel="Label-free Netherlands rail map for pinpointing NS stations"
            lang={lang}
            maxScale={8}
            resetKey={`${seed}-${roundIdx}`}
            cursorClass={revealed ? 'cursor-default' : 'cursor-crosshair'}
            testId="stationpinpointer-map"
            onMapClick={handleMapClick}
          >
            {({ scale }) => {
              const strokeFactor = 1 / Math.pow(scale, 0.7);
              const markerFactor = 1 / Math.pow(scale, 0.75);
              return (
                <>
                  {/* Mainland & Wadden Islands */}
                  <path
                    d={outlinePath}
                    fill="#FFFFFF"
                    stroke="#94A3B8"
                    strokeWidth={1.4 * strokeFactor}
                  />
                  {waddenPaths.map((p, i) => (
                    <path
                      key={i}
                      d={p}
                      fill="#FFFFFF"
                      stroke="#94A3B8"
                      strokeWidth={1.1 * strokeFactor}
                    />
                  ))}
                  {/* IJsselmeer */}
                  <path
                    d={ijsselmeerPath}
                    fill="#DCE8F4"
                    stroke="#94A3B8"
                    strokeWidth={0.9 * strokeFactor}
                  />

                  {/* Subtle unlabeled NS rail corridors */}
                  <g
                    stroke="#CBD5E1"
                    strokeWidth={1.3 * strokeFactor}
                    strokeLinecap="round"
                    opacity="0.85"
                  >
                    {NS_RAIL_EDGES.map((edge, idx) => {
                      const a = STATION_MAP.get(edge.from);
                      const b = STATION_MAP.get(edge.to);
                      if (!a || !b) return null;
                      const [x1, y1] = projectNl(a.lon, a.lat);
                      const [x2, y2] = projectNl(b.lon, b.lat);
                      return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />;
                    })}
                  </g>

                  {/* Error line on reveal */}
                  {revealed && projectedPin && projectedTarget && (
                    <line
                      x1={projectedPin[0]}
                      y1={projectedPin[1]}
                      x2={projectedTarget[0]}
                      y2={projectedTarget[1]}
                      stroke="#003082"
                      strokeWidth={2.4 * markerFactor}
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
                        strokeWidth={2.3 * markerFactor}
                      />
                    </g>
                  )}

                  {/* True Station Marker */}
                  {revealed && projectedTarget && (
                    <g transform={`translate(${projectedTarget[0]}, ${projectedTarget[1]})`}>
                      <circle r={12 * markerFactor} fill={targetPinColor} opacity="0.25" />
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
        </div>

        {/* Station Prompt & Score Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-5 dark:border-[#243247] dark:bg-[#111B2E]">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <TrainFront className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
                {t.roundOf} {roundIdx + 1} / {stations.length}
              </span>
              <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {totalScore} / {maxScore}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-[#DCE3EC] bg-[#F7F8FA] p-5 dark:border-[#243247] dark:bg-[#0B1220]">
              <div className="text-xs font-semibold text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Waar ligt dit NS-station?' : 'Locate this Dutch NS station'}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#003082] dark:text-[#93C5FD]">
                {currentStation.name}
              </h2>
              {(hintUsed || revealed) && (
                <p className="mt-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#5EEAD4]">
                  {lang === 'nl' ? 'Provincie' : 'Province'}: {currentStation.province}
                </p>
              )}
            </div>

            {!revealed && !hintUsed && (
              <button
                type="button"
                onClick={() => setHintUsed(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#526075] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-[#93C5FD]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Toon provinciehint (-100 pt)'
                    : 'Show province hint (-100 pts)'}
                </span>
              </button>
            )}

            {revealed && (
              <div className="mt-4 rounded-xl border border-[#0D9488]/35 bg-[#ECFDF5] p-4 dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#065F46] dark:text-[#5EEAD4]">
                    {lang === 'nl' ? 'Afstand tot station' : 'Distance to station'}
                  </span>
                  <span className="font-mono text-lg font-bold text-[#0D9488] tabular-nums dark:text-[#5EEAD4]">
                    +{currentRoundScore} pts
                  </span>
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                  {currentDistance} km
                </div>
              </div>
            )}

            {/* Completed Rounds History */}
            {results.length > 0 && (
              <div className="mt-5 space-y-1.5">
                {results.map((r, i) => (
                  <div
                    key={r.stationName}
                    className="flex items-center justify-between rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-2 text-xs dark:border-[#243247] dark:bg-[#0B1220]"
                  >
                    <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {i + 1}. {r.stationName}
                    </span>
                    <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                      {r.distanceKm} km · <strong className="text-[#003082] dark:text-[#93C5FD]">{r.score}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            {!revealed ? (
              <button
                type="button"
                disabled={!pinCoords}
                onClick={handleLockPin}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <MapPin className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Bevestig Pin' : 'Lock Pin'}</span>
              </button>
            ) : !finished ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <span>{t.nextRound}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </GameShell>
  );
};
