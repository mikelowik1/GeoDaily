import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, CheckCircle2, Compass, XCircle } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import { RegionFilter, buildEmojiShareCard } from '../../engine/gameLogic';
import {
  formatLat,
  formatLon,
  generateCoordDuelRounds,
} from '../../engine/realGeoLogic';
import { getWorldFeatures } from '../../utils/worldGeo';
import { SvgBounds, boundsFromPoints } from '../../utils/mapViewport';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl } from '../../utils/shareUtils';

interface CoordDuelGameProps {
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
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (payload: {
    solved: boolean;
    score: number;
    label?: string;
  }) => void;
}

export const CoordDuelGame: React.FC<CoordDuelGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'coordduel')!;
  const rounds = useMemo(
    () => generateCoordDuelRounds(seed, singleRoundMode ? 1 : 8, region),
    [seed, region, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [picked, setPicked] = useState<'A' | 'B' | null>(null);
  const [outcomes, setOutcomes] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  const current = rounds[roundIdx];
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const projection = useMemo(() => {
    if (region === 'Europe') {
      return geoNaturalEarth1().center([14, 53]).scale(680).translate([430, 195]);
    }
    return geoNaturalEarth1().scale(152).translate([430, 195]);
  }, [region]);

  const mapPaths = useMemo(() => {
    const pathGen = geoPath(projection);
    return worldFeatures.map((f) => ({
      id: f.featureKey,
      d: pathGen(f) ?? '',
    }));
  }, [worldFeatures, projection]);

  const buildParallelPath = (lat: number): string => {
    const pts: string[] = [];
    for (let lon = -179; lon <= 179; lon += 4) {
      const p = projection([lon, lat]);
      if (p) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const buildMeridianPath = (lon: number): string => {
    const pts: string[] = [];
    for (let lat = -82; lat <= 82; lat += 4) {
      const p = projection([lon, lat]);
      if (p) pts.push(`${pts.length === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const equatorPath = useMemo(() => buildParallelPath(0), [projection]);
  const primeMeridianPath = useMemo(() => buildMeridianPath(0), [projection]);

  const lineA = useMemo(() => {
    if (!picked || !current) return '';
    return current.axis === 'north'
      ? buildParallelPath(current.placeA.lat)
      : buildMeridianPath(current.placeA.lon);
  }, [picked, current, projection]);

  const lineB = useMemo(() => {
    if (!picked || !current) return '';
    return current.axis === 'north'
      ? buildParallelPath(current.placeB.lat)
      : buildMeridianPath(current.placeB.lon);
  }, [picked, current, projection]);

  const ptA = current ? projection([current.placeA.lon, current.placeA.lat]) : null;
  const ptB = current ? projection([current.placeB.lon, current.placeB.lat]) : null;

  const revealBounds = useMemo<SvgBounds | null>(
    () => (picked ? boundsFromPoints([ptA, ptB], 36) : null),
    [picked, ptA, ptB]
  );

  const score = outcomes.filter(Boolean).length * 125;
  const maxScore = rounds.length * 125;

  const handlePick = (side: 'A' | 'B') => {
    if (picked !== null || finished || !current) return;
    setPicked(side);
    const ok = side === current.winner;
    if (ok) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    const next = [...outcomes, ok];
    setOutcomes(next);

    if (singleRoundMode) {
      const winnerPlace = current.winner === 'A' ? current.placeA : current.placeB;
      onMultiplayerSubmit?.({
        solved: ok,
        score: ok ? 1000 : 0,
        label: lang === 'nl' ? winnerPlace.nameNl : winnerPlace.nameEn,
      });
      return;
    }

    if (roundIdx === rounds.length - 1) {
      setFinished(true);
      const finalScore = next.filter(Boolean).length * 125;
      const emojiRow = next
        .map((r) => (r ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
        .join('');
      onComplete?.(finalScore, maxScore, [emojiRow]);
    }
  };

  const handleNext = () => {
    setRoundIdx((i) => i + 1);
    setPicked(null);
  };

  useGameHotkeys({
    enabled: !finished && Boolean(current),
    onAB: picked === null ? (side) => handlePick(side) : undefined,
    onOption:
      picked === null
        ? (idx) => {
            if (idx === 0) handlePick('A');
            else if (idx === 1) handlePick('B');
          }
        : undefined,
    onEnter:
      picked !== null && !singleRoundMode && roundIdx < rounds.length - 1
        ? handleNext
        : undefined,
  });

  const goodColor = colorblind ? '#0072B2' : '#0D9488';
  const badColor = colorblind ? '#D55E00' : '#DC2626';

  const summary: GameResultSummary | null = finished
    ? {
        score,
        maxScore,
        headline:
          score >= 750
            ? lang === 'nl'
              ? 'Meester in Gradennet!'
              : 'Graticule Grandmaster!'
            : lang === 'nl'
              ? `${outcomes.filter(Boolean).length} van ${rounds.length} coördinatenduellen goed`
              : `${outcomes.filter(Boolean).length} of ${rounds.length} coordinate duels won`,
        subline:
          lang === 'nl'
            ? `Totale score: ${score} van ${maxScore} punten.`
            : `Total score: ${score} out of ${maxScore} points.`,
        emojiPreviewRows: [
          outcomes
            .map((r) => (r ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
            .join(''),
        ],
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Breedte- & Lengtegraad Duel' : 'Latitude & Meridian Showdown',
          dateLabel: modeLabel,
          score,
          maxScore,
          rows: [
            outcomes
              .map((r) => (r ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
              .join(''),
          ],
          url: getGameShareUrl('coordduel'),
        }),
      }
    : null;

  if (!current) return null;

  const isNorth = current.axis === 'north';
  const diffDeg = Math.abs(
    isNorth
      ? current.placeA.lat - current.placeB.lat
      : current.placeA.lon - current.placeB.lon
  ).toFixed(2);

  const content = (
    <div className="space-y-4">
      {/* Prompt Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <Compass className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span>
              {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
              {isNorth
                ? lang === 'nl'
                  ? 'Breedtegraad (Parallel)'
                  : 'Latitude (Parallel)'
                : lang === 'nl'
                  ? 'Lengtegraad (Meridiaan)'
                  : 'Longitude (Meridian)'}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#003082] dark:text-[#FFC917]">
            {isNorth
              ? lang === 'nl'
                ? 'Welke plaats ligt NOORDELIJKER?'
                : 'Which place is further NORTH?'
              : lang === 'nl'
                ? 'Welke plaats ligt OOSTELIJKER?'
                : 'Which place is further EAST?'}
          </h2>
          {!singleRoundMode && (
            <div className="mt-2.5 flex items-center gap-1.5">
              {rounds.map((_, idx) => {
                const res = outcomes[idx];
                return (
                  <span
                    key={idx}
                    className={`h-2 w-6 rounded-full transition-colors ${
                      res === undefined
                        ? idx === roundIdx
                          ? 'bg-[#003082] dark:bg-[#FFC917]'
                          : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        : res
                          ? colorblind
                            ? 'bg-[#0072B2]'
                            : 'bg-[#0D9488]'
                          : colorblind
                            ? 'bg-[#D55E00]'
                            : 'bg-[#DC2626]'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {!singleRoundMode && (
            <div className="text-right">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
              <div className="font-mono text-xl font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                {score}{' '}
                <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                  / {maxScore}
                </span>
              </div>
            </div>
          )}
          {picked !== null && !finished && !singleRoundMode && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              <span>{t.nextRound}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Two Place Choices */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(['A', 'B'] as const).map((side) => {
          const place = side === 'A' ? current.placeA : current.placeB;
          const isWinner = current.winner === side;
          const isSelected = picked === side;
          const revealed = picked !== null;

          return (
            <button
              key={side}
              type="button"
              disabled={revealed}
              onClick={() => handlePick(side)}
              className={`flex items-center justify-between rounded-2xl border-2 bg-white p-5 text-left transition-all dark:bg-[#111B2E] ${
                !revealed
                  ? 'border-[#D4DCE6] hover:border-[#003082] hover:bg-[#F8FAFC] dark:border-[#243248] dark:hover:border-[#FFC917] dark:hover:bg-[#162238]'
                  : isWinner
                    ? colorblind
                      ? 'border-[#0072B2] bg-[#EFF6FF] dark:bg-[#12263F]'
                      : 'border-[#0D9488] bg-[#F2FBF7] dark:bg-[#0F2A2A]'
                    : isSelected
                      ? colorblind
                        ? 'border-[#D55E00] bg-[#FFF7ED] dark:bg-[#2F1B12]'
                        : 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#2D1418]'
                      : 'border-[#E2E8F0] opacity-75 dark:border-[#1E2B40]'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  <span>{lang === 'nl' ? `Plaats ${side}` : `Place ${side}`}</span>
                  {!revealed && (
                    <kbd className="rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#94A3B8]">
                      {side}
                    </kbd>
                  )}
                </div>
                <div className="mt-0.5 font-display text-xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  {lang === 'nl' ? place.nameNl : place.nameEn}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? place.countryNl : place.countryEn}
                </div>
              </div>

              {revealed && (
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {isWinner ? (
                      <CheckCircle2 className="h-4 w-4" style={{ color: goodColor }} />
                    ) : isSelected ? (
                      <XCircle className="h-4 w-4" style={{ color: badColor }} />
                    ) : null}
                    <span
                      className="font-mono text-base font-bold tabular-nums"
                      style={{ color: isWinner ? goodColor : undefined }}
                    >
                      {isNorth ? formatLat(place.lat) : formatLon(place.lon)}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    {isNorth ? formatLon(place.lon) : formatLat(place.lat)}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Zoomable Graticule Reveal Map */}
      <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243248] dark:bg-[#0A1628]">
        <ZoomableSvgMap
          width={860}
          height={380}
          svgClassName="h-[260px] w-full sm:h-[340px]"
          ariaLabel="Coordinate showdown map showing parallels and meridians"
          lang={lang}
          maxScale={12}
          enableDoubleClickZoom
          resetKey={`${seed}-${region}-${roundIdx}`}
          focusBounds={picked ? revealBounds : null}
          focusKey={picked ? `${seed}-${region}-${roundIdx}-${picked}` : null}
          focusPadding={60}
          focusMaxScale={6.5}
          focusLabel={lang === 'nl' ? 'Zoom in op plaatsen' : 'Zoom to places'}
          testId="coordduel-map"
        >
          {({ scale }) => {
            const markerFactor = 1 / Math.pow(scale, 0.75);
            const nameA = lang === 'nl' ? current.placeA.nameNl : current.placeA.nameEn;
            const nameB = lang === 'nl' ? current.placeB.nameNl : current.placeB.nameEn;
            const renderTag = (text: string, bg: string) => {
              const w = Math.max(42, text.length * 5.8 + 12) * markerFactor;
              const h = 16 * markerFactor;
              return (
                <g
                  transform={`translate(0, ${-17 * markerFactor})`}
                  className="pointer-events-none"
                >
                  <rect
                    x={-w / 2}
                    y={-h / 2}
                    width={w}
                    height={h}
                    rx={4 * markerFactor}
                    fill={bg}
                    fillOpacity="0.93"
                    stroke="#FFFFFF"
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={0.9}
                  />
                  <text
                    y={2.8 * markerFactor}
                    textAnchor="middle"
                    fontSize={8.8 * markerFactor}
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {text}
                  </text>
                </g>
              );
            };
            return (
              <>
                {/* Base World Polygons */}
                {mapPaths.map((p) => (
                  <path
                    key={p.id}
                    d={p.d}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    className="fill-white stroke-[#8CA0B8] dark:fill-[#1A2940] dark:stroke-[#3B506B]"
                    strokeWidth={0.75}
                  />
                ))}

                {/* Reference Equator (0°) & Prime Meridian (0°) */}
                {equatorPath && (
                  <path
                    d={equatorPath}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    stroke="#64748B"
                    strokeWidth={0.95}
                    strokeDasharray="4 4"
                    opacity="0.65"
                  />
                )}
                {primeMeridianPath && (
                  <path
                    d={primeMeridianPath}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    stroke="#64748B"
                    strokeWidth={0.95}
                    strokeDasharray="4 4"
                    opacity="0.65"
                  />
                )}

                {/* Revealed Parallels or Meridians */}
                {picked && lineA && (
                  <path
                    d={lineA}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    stroke={current.winner === 'A' ? goodColor : '#64748B'}
                    strokeWidth={current.winner === 'A' ? 2.4 : 1.6}
                    strokeDasharray={current.winner === 'A' ? undefined : '6 4'}
                  />
                )}
                {picked && lineB && (
                  <path
                    d={lineB}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    stroke={current.winner === 'B' ? goodColor : '#64748B'}
                    strokeWidth={current.winner === 'B' ? 2.4 : 1.6}
                    strokeDasharray={current.winner === 'B' ? undefined : '6 4'}
                  />
                )}

                {/* City Pins on Reveal */}
                {picked && ptA && (
                  <g transform={`translate(${ptA[0]}, ${ptA[1]})`}>
                    <circle
                      r={11 * markerFactor}
                      fill={current.winner === 'A' ? goodColor : '#64748B'}
                      opacity="0.22"
                    />
                    <circle
                      r={8 * markerFactor}
                      fill={current.winner === 'A' ? goodColor : '#64748B'}
                      stroke="#FFFFFF"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={1.8}
                    />
                    <text
                      y={3.2 * markerFactor}
                      textAnchor="middle"
                      fontSize={9 * markerFactor}
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      A
                    </text>
                    {renderTag(nameA, current.winner === 'A' ? goodColor : '#475569')}
                  </g>
                )}
                {picked && ptB && (
                  <g transform={`translate(${ptB[0]}, ${ptB[1]})`}>
                    <circle
                      r={11 * markerFactor}
                      fill={current.winner === 'B' ? goodColor : '#64748B'}
                      opacity="0.22"
                    />
                    <circle
                      r={8 * markerFactor}
                      fill={current.winner === 'B' ? goodColor : '#64748B'}
                      stroke="#FFFFFF"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={1.8}
                    />
                    <text
                      y={3.2 * markerFactor}
                      textAnchor="middle"
                      fontSize={9 * markerFactor}
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      B
                    </text>
                    {renderTag(nameB, current.winner === 'B' ? goodColor : '#475569')}
                  </g>
                )}
              </>
            );
          }}
        </ZoomableSvgMap>

          {picked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-xs text-[#334155] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]">
              <span>
                <strong style={{ color: goodColor }}>
                  {lang === 'nl'
                    ? current.winner === 'A'
                      ? current.placeA.nameNl
                      : current.placeB.nameNl
                    : current.winner === 'A'
                      ? current.placeA.nameEn
                      : current.placeB.nameEn}
                </strong>{' '}
                {isNorth
                  ? lang === 'nl'
                    ? `ligt ${diffDeg}° noordelijker.`
                    : `is ${diffDeg}° further north.`
                  : lang === 'nl'
                    ? `ligt ${diffDeg}° oostelijker.`
                    : `is ${diffDeg}° further east.`}
              </span>
              <span className="font-mono text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Doorgetrokken lijn = winnaar' : 'Solid graticule line = winner'}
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
