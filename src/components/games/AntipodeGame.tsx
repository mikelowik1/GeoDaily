import React, { useMemo, useState } from 'react';
import { geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, MapPin, Orbit } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import { buildEmojiShareCard } from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import {
  formatLat,
  formatLon,
  generateAntipodeRounds,
  scoreAntipodeDistance,
} from '../../engine/realGeoLogic';
import { getWorldFeatures } from '../../utils/worldGeo';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';

interface AntipodeGameProps {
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
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: {
    pinLat: number;
    pinLon: number;
    distanceKm: number;
    score: number;
    label?: string;
  }) => void;
}

interface AntipodeRoundResult {
  originName: string;
  distanceKm: number;
  score: number;
}

export const AntipodeGame: React.FC<AntipodeGameProps> = ({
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
  singleRoundMode = false,
  onMultiplayerSubmit,
}) => {
  const t = UI_TEXT[lang];
  const meta = GAMES_CATALOG.find((g) => g.id === 'antipode')!;

  const rounds = useMemo(
    () => generateAntipodeRounds(seed, singleRoundMode ? 1 : 5),
    [seed, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<AntipodeRoundResult[]>([]);
  const [finished, setFinished] = useState(false);

  const current = rounds[roundIdx];
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const projection = useMemo(
    () => geoNaturalEarth1().scale(158).translate([430, 225]),
    []
  );

  const mapPaths = useMemo(() => {
    const pathGen = geoPath(projection);
    return worldFeatures.map((f) => ({
      id: f.featureKey,
      d: pathGen(f) ?? '',
    }));
  }, [worldFeatures, projection]);

  const equatorLine = useMemo(() => {
    const pts: string[] = [];
    for (let lon = -179; lon <= 179; lon += 5) {
      const p = projection([lon, 0]);
      if (p) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  }, [projection]);

  const primeMeridianLine = useMemo(() => {
    const pts: string[] = [];
    for (let lat = -82; lat <= 82; lat += 4) {
      const p = projection([0, lat]);
      if (p) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  }, [projection]);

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
    const distanceKm = haversineKm(pinLat, pinLon, current.antipodeLat, current.antipodeLon);
    const score = scoreAntipodeDistance(distanceKm);

    if (score >= 650) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const entry: AntipodeRoundResult = {
      originName: lang === 'nl' ? current.origin.nameNl : current.origin.nameEn,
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
        label: lang === 'nl' ? current.origin.nameNl : current.origin.nameEn,
      });
      return;
    }

    if (roundIdx === rounds.length - 1) {
      setFinished(true);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = rounds.length * 1000;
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
    onEnter: !revealed
      ? pinCoords
        ? handleLockPin
        : undefined
      : !singleRoundMode && roundIdx < rounds.length - 1
        ? handleNext
        : undefined,
  });

  // Geodesic arc between user's guessed antipode and true antipode
  const geodesicPath = useMemo(() => {
    if (!revealed || !pinCoords || !current) return '';
    const interp = geoInterpolate(pinCoords, [current.antipodeLon, current.antipodeLat]);
    const pts: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const p = projection(interp(i / 32));
      if (p) pts.push(`${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  }, [revealed, pinCoords, current, projection]);

  const projectedOrigin = current ? projection([current.origin.lon, current.origin.lat]) : null;
  const projectedPin = pinCoords ? projection(pinCoords) : null;
  const projectedAntipode = current
    ? projection([current.antipodeLon, current.antipodeLat])
    : null;

  const currentDistance =
    pinCoords && current
      ? haversineKm(pinCoords[1], pinCoords[0], current.antipodeLat, current.antipodeLon)
      : 0;
  const currentRoundScore = pinCoords ? scoreAntipodeDistance(currentDistance) : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = rounds.length * 1000;

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 3800
            ? lang === 'nl'
              ? '3D-Aardbol Meester!'
              : '3D Globe Navigator!'
            : lang === 'nl'
              ? '5 Tegenvoeters Gevonden'
              : '5 Antipodes Mapped',
        subline:
          lang === 'nl'
            ? `Totale score ${totalScore} van ${maxScore} punten.`
            : `Total score ${totalScore} out of ${maxScore} points.`,
        emojiPreviewRows: results.map((r, i) => {
          const icon = r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
          return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km`;
        }),
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Tegenvoeter Jager' : 'Antipode Hunter',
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

  const originName = lang === 'nl' ? current.origin.nameNl : current.origin.nameEn;
  const originCountry = lang === 'nl' ? current.origin.countryNl : current.origin.countryEn;

  const content = (
    <div className="space-y-4">
      {/* Origin Prompt Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <Orbit className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span>
              {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
              {lang === 'nl'
                ? 'Graaf recht door de aarde — waar kom je boven?'
                : 'Tunnel straight through Earth’s center — where do you emerge?'}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-2xl font-bold text-[#003082] dark:text-[#FFC917]">{originName}</h2>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">{originCountry}</span>
            <span className="rounded-md bg-[#EEF3FA] px-2 py-0.5 font-mono text-xs font-semibold text-[#003082] tabular-nums dark:bg-[#1E2E4A] dark:text-[#E2E8F0]">
              {formatLat(current.origin.lat)}, {formatLon(current.origin.lon)}
            </span>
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
              <span>{lang === 'nl' ? 'Bevestig Tegenvoeter' : 'Lock Antipode'}</span>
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

      {/* Zoomable Global Map Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243248] dark:bg-[#0E1E36]">
        <ZoomableSvgMap
          width={860}
          height={440}
          svgClassName="h-[320px] w-full sm:h-[430px]"
          ariaLabel="Global map for finding the exact antipode of the pinned origin city"
            lang={lang}
            maxScale={10}
            resetKey={`${seed}-${roundIdx}`}
            cursorClass={revealed ? 'cursor-default' : 'cursor-crosshair'}
            testId="antipode-map"
            onMapClick={handleMapClick}
          >
            {({ scale }) => {
              const strokeFactor = 1 / Math.pow(scale, 0.7);
              const markerFactor = 1 / Math.pow(scale, 0.75);
              return (
                <>
                  {/* Base World Polygons */}
                  {mapPaths.map((p) => (
                    <path
                      key={p.id}
                      d={p.d}
                      className="fill-[#F9FAFB] stroke-[#B6C4D4] dark:fill-[#1B2A41] dark:stroke-[#334155]"
                      strokeWidth={0.7 * strokeFactor}
                    />
                  ))}

                  {/* Equator & Prime Meridian Orientation Lines */}
                  <path
                    d={equatorLine}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth={0.9 * strokeFactor}
                    strokeDasharray={`${4 * strokeFactor} ${4 * strokeFactor}`}
                    opacity="0.7"
                  />
                  <path
                    d={primeMeridianLine}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth={0.9 * strokeFactor}
                    strokeDasharray={`${4 * strokeFactor} ${4 * strokeFactor}`}
                    opacity="0.7"
                  />

                  {/* Origin City Marker (Always Visible in NS Blue / Sky) */}
                  {projectedOrigin && (
                    <g transform={`translate(${projectedOrigin[0]}, ${projectedOrigin[1]})`}>
                      <circle
                        r={11 * markerFactor}
                        className="fill-[#003082] dark:fill-[#60A5FA]"
                        opacity="0.24"
                      />
                      <circle
                        r={6.5 * markerFactor}
                        className="fill-[#003082] dark:fill-[#60A5FA]"
                        stroke="#FFFFFF"
                        strokeWidth={2.2 * markerFactor}
                      />
                    </g>
                  )}

                  {/* Geodesic Arc Between Player Pin and True Antipode */}
                  {revealed && geodesicPath && (
                    <path
                      d={geodesicPath}
                      fill="none"
                      className="stroke-[#003082] dark:stroke-[#FFC917]"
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
                        strokeWidth={2.4 * markerFactor}
                      />
                    </g>
                  )}

                  {/* True Antipode Marker on Reveal */}
                  {revealed && projectedAntipode && (
                    <g transform={`translate(${projectedAntipode[0]}, ${projectedAntipode[1]})`}>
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

          {/* Compact Map Legend / Reveal Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243248] dark:bg-[#111B2E]">
            {revealed ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {lang === 'nl' ? 'Afstand tot echte tegenvoeter:' : 'Distance to true antipode:'}{' '}
                    <strong className="font-mono text-[#003082] tabular-nums dark:text-[#FFC917]">
                      {currentDistance.toLocaleString()} km
                    </strong>
                  </span>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    ({formatLat(current.antipodeLat)}, {formatLon(current.antipodeLon)})
                  </span>
                </div>
                <span
                  className="font-mono font-bold tabular-nums"
                  style={{ color: targetPinColor }}
                >
                  +{currentRoundScore} pts
                </span>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#526075] dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#003082] dark:bg-[#60A5FA]" />
                  {lang === 'nl' ? 'Startstad' : 'Origin city'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: userPinColor }}
                  />
                  {lang === 'nl' ? 'Jouw tegenvoeter-pin' : 'Your antipode pin'}
                </span>
                <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Tip: keer Noord/Zuid om en schuif 180° in lengtegraad'
                    : 'Tip: flip North/South latitude and shift 180° in longitude'}
                </span>
              </div>
            )}
          </div>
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
