import React, { useMemo, useState } from 'react';
import { geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { ArrowRight, CheckCircle2, Compass, XCircle } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generateDistanceDuelRounds,
} from '../../engine/gameLogic';
import { getWorldFeatures } from '../../utils/worldGeo';
import { SvgBounds, boundsFromPoints } from '../../utils/mapViewport';
import { GameResultSummary, GameShell } from '../GameShell';
import { ZoomableSvgMap } from '../ZoomableSvgMap';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl } from '../../utils/shareUtils';

interface DistanceDuelGameProps {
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

export const DistanceDuelGame: React.FC<DistanceDuelGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'distanceduel')!;
  const rounds = useMemo(
    () => generateDistanceDuelRounds(seed, 8, region),
    [seed, region]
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

  const buildArc = (from: [number, number], to: [number, number]): string => {
    const interp = geoInterpolate(from, to);
    const pts: string[] = [];
    let prevX: number | null = null;
    for (let i = 0; i <= 32; i++) {
      const p = projection(interp(i / 32));
      if (!p) {
        prevX = null;
        continue;
      }
      const cmd = prevX === null || Math.abs(p[0] - prevX) > 250 ? 'M' : 'L';
      pts.push(`${cmd}${p[0].toFixed(1)},${p[1].toFixed(1)}`);
      prevX = p[0];
    }
    return pts.join(' ');
  };

  const anchorPt = current ? projection([current.anchor.lon, current.anchor.lat]) : null;
  const cityAPt = current ? projection([current.cityA.lon, current.cityA.lat]) : null;
  const cityBPt = current ? projection([current.cityB.lon, current.cityB.lat]) : null;

  const arcA = useMemo(
    () =>
      picked && current
        ? buildArc([current.anchor.lon, current.anchor.lat], [current.cityA.lon, current.cityA.lat])
        : '',
    [picked, current, projection]
  );
  const arcB = useMemo(
    () =>
      picked && current
        ? buildArc([current.anchor.lon, current.anchor.lat], [current.cityB.lon, current.cityB.lat])
        : '',
    [picked, current, projection]
  );

  const revealBounds = useMemo<SvgBounds | null>(() => {
    if (!picked || !current) return null;
    const samplePts: Array<[number, number] | null> = [anchorPt, cityAPt, cityBPt];
    const interpA = geoInterpolate(
      [current.anchor.lon, current.anchor.lat],
      [current.cityA.lon, current.cityA.lat]
    );
    const interpB = geoInterpolate(
      [current.anchor.lon, current.anchor.lat],
      [current.cityB.lon, current.cityB.lat]
    );
    for (let i = 1; i < 12; i++) {
      samplePts.push(projection(interpA(i / 12)));
      samplePts.push(projection(interpB(i / 12)));
    }
    return boundsFromPoints(samplePts, 28);
  }, [picked, current, anchorPt, cityAPt, cityBPt, projection]);

  const score = outcomes.filter(Boolean).length * 125;
  const maxScore = rounds.length * 125;

  const handlePick = (side: 'A' | 'B') => {
    if (picked !== null || finished || !current) return;
    setPicked(side);
    const ok = side === current.closer;
    if (ok) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    const next = [...outcomes, ok];
    setOutcomes(next);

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
    enabled: !finished,
    onAB: (choice) => {
      if (picked === null) handlePick(choice);
    },
    onOption: (idx) => {
      if (picked === null) {
        if (idx === 0) handlePick('A');
        else if (idx === 1) handlePick('B');
      }
    },
    onEnter: () => {
      if (picked !== null && !finished) handleNext();
    },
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
              ? 'Scherp Gevoel voor Afstanden!'
              : 'Great-Circle Navigator!'
            : lang === 'nl'
              ? `${outcomes.filter(Boolean).length} van ${rounds.length} duels gewonnen`
              : `${outcomes.filter(Boolean).length} of ${rounds.length} duels won`,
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
          gameName: lang === 'nl' ? 'Afstandsduel' : 'Distance Duel',
          dateLabel: modeLabel,
          score,
          maxScore,
          rows: [
            outcomes
              .map((r) => (r ? (colorblind ? '🟦' : '🟩') : colorblind ? '🟧' : '🟥'))
              .join(''),
          ],
          url: getGameShareUrl('distanceduel'),
        }),
      }
    : null;

  if (!current) return null;

  const anchorName = lang === 'nl' ? current.anchor.nameNl : current.anchor.nameEn;
  const anchorCountry = lang === 'nl' ? current.anchor.countryNl : current.anchor.countryEn;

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
      <div className="space-y-4">
        {/* Prompt Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243247] dark:bg-[#111B2E]">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              <Compass className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
              <span>
                {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
                {lang === 'nl' ? 'Welke stad ligt het dichtst bij:' : 'Which city is closer to:'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <h2 className="font-display text-2xl font-bold text-[#003082] dark:text-[#93C5FD]">{anchorName}</h2>
              <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">{anchorCountry}</span>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              {rounds.map((_, idx) => {
                const res = outcomes[idx];
                return (
                  <span
                    key={idx}
                    className={`h-2 w-6 rounded-full transition-colors ${
                      res === undefined
                        ? idx === roundIdx
                          ? 'bg-[#003082] dark:bg-[#60A5FA]'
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
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
              <div className="font-mono text-xl font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {score} <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">/ {maxScore}</span>
              </div>
            </div>
            {picked !== null && !finished && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <span>{t.nextRound}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Two City Choices */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(['A', 'B'] as const).map((side) => {
            const city = side === 'A' ? current.cityA : current.cityB;
            const distKm = side === 'A' ? current.distanceAKm : current.distanceBKm;
            const isCloser = current.closer === side;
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
                    ? 'border-[#D4DCE6] hover:border-[#003082] hover:bg-[#F8FAFC] dark:border-[#243247] dark:hover:border-[#60A5FA] dark:hover:bg-[#151F32]'
                    : isCloser
                      ? colorblind
                        ? 'border-[#0072B2] bg-[#EFF6FF] dark:border-[#38BDF8] dark:bg-[#12263F]'
                        : 'border-[#0D9488] bg-[#F2FBF7] dark:border-[#14B8A6] dark:bg-[#0D2A29]'
                      : isSelected
                        ? colorblind
                          ? 'border-[#D55E00] bg-[#FFF7ED] dark:border-[#FB923C] dark:bg-[#2F1B12]'
                          : 'border-[#DC2626] bg-[#FEF2F2] dark:border-[#F87171] dark:bg-[#2A1215]'
                        : 'border-[#E2E8F0] opacity-75 dark:border-[#1E293B]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    <span>{lang === 'nl' ? `Optie ${side}` : `Option ${side}`}</span>
                    {!revealed && (
                      <kbd className="rounded border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#94A3B8]">
                        {side}
                      </kbd>
                    )}
                  </div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#0F1B2D] dark:text-white">
                    {lang === 'nl' ? city.nameNl : city.nameEn}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? city.countryNl : city.countryEn}
                  </div>
                </div>

                {revealed && (
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isCloser ? (
                        <CheckCircle2 className="h-4 w-4" style={{ color: goodColor }} />
                      ) : isSelected ? (
                        <XCircle className="h-4 w-4" style={{ color: badColor }} />
                      ) : null}
                      <span
                        className="font-mono text-base font-bold tabular-nums dark:text-white"
                        style={isCloser ? { color: goodColor } : undefined}
                      >
                        {distKm.toLocaleString()} km
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {isCloser
                        ? lang === 'nl'
                          ? 'Dichterbij'
                          : 'Closer'
                        : lang === 'nl'
                          ? 'Verder weg'
                          : 'Farther'}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Zoomable Geodesic Reveal Map */}
        <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243247] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={860}
            height={380}
            svgClassName="h-[260px] w-full sm:h-[340px]"
            ariaLabel="Distance duel world map"
            lang={lang}
            maxScale={12}
            enableDoubleClickZoom
            resetKey={`${seed}-${region}-${roundIdx}`}
            focusBounds={picked ? revealBounds : null}
            focusKey={picked ? `${seed}-${region}-${roundIdx}-${picked}` : null}
            focusPadding={56}
            focusMaxScale={6.5}
            focusLabel={lang === 'nl' ? 'Zoom in op steden' : 'Zoom to cities'}
            testId="distanceduel-map"
          >
            {({ scale }) => {
              const markerFactor = 1 / Math.pow(scale, 0.75);
              const cityAName = lang === 'nl' ? current.cityA.nameNl : current.cityA.nameEn;
              const cityBName = lang === 'nl' ? current.cityB.nameNl : current.cityB.nameEn;
              const renderTag = (text: string, bg: string) => {
                const w = Math.max(40, text.length * 5.8 + 12) * markerFactor;
                const h = 16 * markerFactor;
                return (
                  <g
                    transform={`translate(0, ${-16 * markerFactor})`}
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

                  {/* Reveal Geodesic Arcs */}
                  {picked && arcA && (
                    <path
                      d={arcA}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      stroke={current.closer === 'A' ? goodColor : '#64748B'}
                      strokeWidth={current.closer === 'A' ? 2.6 : 1.7}
                      strokeDasharray={current.closer === 'A' ? '7 4' : '5 4'}
                    />
                  )}
                  {picked && arcB && (
                    <path
                      d={arcB}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      stroke={current.closer === 'B' ? goodColor : '#64748B'}
                      strokeWidth={current.closer === 'B' ? 2.6 : 1.7}
                      strokeDasharray={current.closer === 'B' ? '7 4' : '5 4'}
                    />
                  )}

                  {/* Anchor City Marker (always shown) */}
                  {anchorPt && (
                    <g transform={`translate(${anchorPt[0]}, ${anchorPt[1]})`}>
                      <circle
                        r={11 * markerFactor}
                        className="fill-[#003082] dark:fill-[#60A5FA]"
                        opacity="0.24"
                      />
                      <circle
                        r={6.5 * markerFactor}
                        className="fill-[#003082] dark:fill-[#60A5FA]"
                        stroke="#FFFFFF"
                        vectorEffect="non-scaling-stroke"
                        strokeWidth={2}
                      />
                      {picked && renderTag(anchorName, '#003082')}
                    </g>
                  )}

                  {/* Candidate Pins on Reveal */}
                  {picked && cityAPt && (
                    <g transform={`translate(${cityAPt[0]}, ${cityAPt[1]})`}>
                      <circle
                        r={8 * markerFactor}
                        fill={current.closer === 'A' ? goodColor : '#64748B'}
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
                      {renderTag(
                        cityAName,
                        current.closer === 'A' ? goodColor : '#475569'
                      )}
                    </g>
                  )}
                  {picked && cityBPt && (
                    <g transform={`translate(${cityBPt[0]}, ${cityBPt[1]})`}>
                      <circle
                        r={8 * markerFactor}
                        fill={current.closer === 'B' ? goodColor : '#64748B'}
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
                      {renderTag(
                        cityBName,
                        current.closer === 'B' ? goodColor : '#475569'
                      )}
                    </g>
                  )}
                </>
              );
            }}
          </ZoomableSvgMap>
          {picked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-xs text-[#334155] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#CBD5E1]">
              <span>
                <strong style={{ color: goodColor }}>
                  {current.closer === 'A'
                    ? lang === 'nl'
                      ? current.cityA.nameNl
                      : current.cityA.nameEn
                    : lang === 'nl'
                      ? current.cityB.nameNl
                      : current.cityB.nameEn}
                </strong>{' '}
                {lang === 'nl'
                  ? `ligt ${Math.abs(current.distanceAKm - current.distanceBKm).toLocaleString()} km dichter bij ${anchorName}.`
                  : `is ${Math.abs(current.distanceAKm - current.distanceBKm).toLocaleString()} km closer to ${anchorName}.`}
              </span>
              <span className="font-mono text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                A: {current.distanceAKm.toLocaleString()} km · B: {current.distanceBKm.toLocaleString()} km
              </span>
            </div>
          )}
        </div>
      </div>
    </GameShell>
  );
};
