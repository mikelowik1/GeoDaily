import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, CloudSun, HelpCircle, XCircle } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import { ClimateStation } from '../../data/realGeoData';
import { RegionFilter, buildEmojiShareCard } from '../../engine/gameLogic';
import { formatLat, formatLon, generateClimateRounds } from '../../engine/realGeoLogic';
import { GameResultSummary, GameShell } from '../GameShell';
import { playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl } from '../../utils/shareUtils';

interface ClimateDetectiveGameProps {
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

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_NL = ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];

interface ClimographProps {
  station: ClimateStation;
  lang: Lang;
  colorblind: boolean;
}

const WalterLiethClimograph: React.FC<ClimographProps> = ({ station, lang, colorblind }) => {
  const width = 680;
  const height = 290;
  const padL = 54;
  const padR = 58;
  const padT = 24;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const minRawT = Math.min(...station.tempC);
  const maxRawT = Math.max(...station.tempC);
  const minT = Math.min(-10, Math.floor((minRawT - 4) / 10) * 10);
  const maxT = Math.max(35, Math.ceil((maxRawT + 4) / 10) * 10);

  const maxRawP = Math.max(...station.precipMm);
  const maxP = Math.max(120, Math.ceil(maxRawP / 40) * 40);

  const yTemp = (t: number) => padT + ((maxT - t) / (maxT - minT)) * plotH;
  const yPrecip = (p: number) => padT + ((maxP - p) / maxP) * plotH;
  const colW = plotW / 12;
  const xMonth = (idx: number) => padL + colW * idx + colW / 2;

  const tempTicks: number[] = [];
  const tempStep = maxT - minT > 60 ? 20 : 10;
  for (let v = minT; v <= maxT; v += tempStep) {
    tempTicks.push(v);
  }

  const precipTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxP * r));

  const tempPoints = station.tempC
    .map((val, i) => `${xMonth(i).toFixed(1)},${yTemp(val).toFixed(1)}`)
    .join(' ');

  const barColor = colorblind ? '#56B4E9' : '#3B82F6';
  const tempColor = colorblind ? '#D55E00' : '#DC2626';
  const months = lang === 'nl' ? MONTHS_NL : MONTHS_EN;

  const meanTemp = (station.tempC.reduce((a, b) => a + b, 0) / 12).toFixed(1);
  const tempRange = (maxRawT - minRawT).toFixed(1);
  const totalPrecip = Math.round(station.precipMm.reduce((a, b) => a + b, 0));

  return (
    <div className="rounded-2xl border border-[#D4DCE6] bg-white p-4 sm:p-5 dark:border-[#243248] dark:bg-[#111B2E]">
      {/* Compact Climate Metrics Strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF1F6] pb-3 text-xs dark:border-[#243248]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#334155] dark:text-[#CBD5E1]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: tempColor }}
            />
            {lang === 'nl' ? 'Gem. temp:' : 'Mean temp:'}{' '}
            <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">{meanTemp}°C</strong>
          </span>
          <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
            {lang === 'nl' ? 'Amplitude:' : 'Annual range:'}{' '}
            <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">Δ {tempRange}°C</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#334155] dark:text-[#CBD5E1]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: barColor }}
            />
            {lang === 'nl' ? 'Jaarneerslag:' : 'Annual precip:'}{' '}
            <strong className="font-mono text-[#0F1B2D] tabular-nums dark:text-[#F1F5F9]">
              {totalPrecip.toLocaleString()} mm
            </strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'nl' ? 'Klimaatdiagram (Jan–Dec)' : 'Climograph (Jan–Dec)'}
        </span>
      </div>

      {/* Responsive Walter-Lieth SVG */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[230px] w-full sm:h-[270px]"
        role="img"
        aria-label={
          lang === 'nl'
            ? 'Klimaatdiagram met maandelijkse temperatuur en neerslag'
            : 'Monthly temperature and precipitation climograph'
        }
        data-testid="climograph-svg"
      >
        {/* Horizontal Gridlines & Left Temperature Ticks */}
        {tempTicks.map((tick) => {
          const y = yTemp(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                className={
                  isZero
                    ? 'stroke-[#64748B] dark:stroke-[#94A3B8]'
                    : 'stroke-[#E2E8F0] dark:stroke-[#1E293B]'
                }
                strokeWidth={isZero ? 1.3 : 1}
                strokeDasharray={isZero ? '5 4' : undefined}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontFamily="monospace"
                fill={tempColor}
                fontWeight={isZero ? '700' : '600'}
              >
                {tick}°
              </text>
            </g>
          );
        })}

        {/* Right Precipitation Ticks */}
        {precipTicks.map((tick) => {
          const y = yPrecip(tick);
          return (
            <text
              key={tick}
              x={width - padR + 8}
              y={y + 4}
              textAnchor="start"
              fontSize="11"
              fontFamily="monospace"
              fill={barColor}
              fontWeight="600"
            >
              {tick}
            </text>
          );
        })}

        {/* Axis Unit Headers */}
        <text
          x={padL - 8}
          y={14}
          textAnchor="end"
          fontSize="11"
          fontWeight="700"
          fill={tempColor}
        >
          °C
        </text>
        <text
          x={width - padR + 8}
          y={14}
          textAnchor="start"
          fontSize="11"
          fontWeight="700"
          fill={barColor}
        >
          mm
        </text>

        {/* Precipitation Bars */}
        {station.precipMm.map((mm, idx) => {
          const barW = colW * 0.56;
          const x = xMonth(idx) - barW / 2;
          const y = yPrecip(mm);
          const h = Math.max(1.5, padT + plotH - y);
          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={3}
                fill={barColor}
                opacity="0.72"
              >
                <title>
                  {months[idx]}: {mm} mm, {station.tempC[idx]}°C
                </title>
              </rect>
            </g>
          );
        })}

        {/* Temperature Polyline */}
        <polyline
          points={tempPoints}
          fill="none"
          stroke={tempColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Temperature Nodes */}
        {station.tempC.map((val, idx) => (
          <circle
            key={idx}
            cx={xMonth(idx)}
            cy={yTemp(val)}
            r="4.2"
            fill={tempColor}
            className="stroke-white dark:stroke-[#111B2E]"
            strokeWidth="1.8"
          >
            <title>
              {months[idx]}: {val}°C ({station.precipMm[idx]} mm)
            </title>
          </circle>
        ))}

        {/* X-Axis Baseline & Month Labels */}
        <line
          x1={padL}
          x2={width - padR}
          y1={padT + plotH}
          y2={padT + plotH}
          className="stroke-[#CBD5E1] dark:stroke-[#334155]"
          strokeWidth="1.2"
        />
        {months.map((m, idx) => (
          <text
            key={m}
            x={xMonth(idx)}
            y={height - 14}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            className="fill-[#475569] dark:fill-[#CBD5E1]"
          >
            {m}
          </text>
        ))}
      </svg>
    </div>
  );
};

export const ClimateDetectiveGame: React.FC<ClimateDetectiveGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'climatedetective')!;
  const rounds = useMemo(
    () => generateClimateRounds(seed, singleRoundMode ? 1 : 5, region),
    [seed, region, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const current = rounds[roundIdx];
  const maxScore = rounds.length * 200;
  const totalScore = roundScores.reduce((a, b) => a + b, 0);

  const handlePick = (stationId: string) => {
    if (pickedId !== null || finished || !current) return;
    setPickedId(stationId);
    const ok = stationId === current.station.id;
    const pts = ok ? (hintUsed ? 150 : 200) : 0;

    if (ok) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    const nextScores = [...roundScores, pts];
    setRoundScores(nextScores);

    if (singleRoundMode) {
      onMultiplayerSubmit?.({
        solved: ok,
        score: ok ? (hintUsed ? 750 : 1000) : 0,
        label: lang === 'nl' ? current.station.nameNl : current.station.nameEn,
      });
      return;
    }

    if (roundIdx === rounds.length - 1) {
      setFinished(true);
      const finalScore = nextScores.reduce((a, b) => a + b, 0);
      const emojiRow = nextScores
        .map((s) =>
          s >= 200
            ? colorblind
              ? '🟦'
              : '🟩'
            : s > 0
              ? '🟨'
              : colorblind
                ? '🟧'
                : '🟥'
        )
        .join('');
      onComplete?.(finalScore, maxScore, [emojiRow]);
    }
  };

  const handleNext = () => {
    setRoundIdx((i) => i + 1);
    setPickedId(null);
    setHintUsed(false);
  };

  useGameHotkeys({
    enabled: !finished && Boolean(current),
    onHint: pickedId === null && !hintUsed ? () => setHintUsed(true) : undefined,
    onOption:
      pickedId === null && current
        ? (idx) => {
            if (current.options[idx]) handlePick(current.options[idx].id);
          }
        : undefined,
    onEnter:
      pickedId !== null && !singleRoundMode && roundIdx < rounds.length - 1
        ? handleNext
        : undefined,
  });

  const goodColor = colorblind ? '#0072B2' : '#0D9488';
  const badColor = colorblind ? '#D55E00' : '#DC2626';

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 800
            ? lang === 'nl'
              ? 'Köppen-Klimatoloog!'
              : 'Köppen Climatologist!'
            : lang === 'nl'
              ? `${roundScores.filter((s) => s > 0).length} van ${rounds.length} klimaten herkend`
              : `${roundScores.filter((s) => s > 0).length} of ${rounds.length} climates identified`,
        subline:
          lang === 'nl'
            ? `Totale score: ${totalScore} van ${maxScore} punten.`
            : `Total score: ${totalScore} out of ${maxScore} points.`,
        emojiPreviewRows: [
          roundScores
            .map((s) =>
              s >= 200
                ? colorblind
                  ? '🟦'
                  : '🟩'
                : s > 0
                  ? '🟨'
                  : colorblind
                    ? '🟧'
                    : '🟥'
            )
            .join(''),
        ],
        shareText: buildEmojiShareCard({
          gameName: lang === 'nl' ? 'Klimaatdetective' : 'Climate Detective',
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: [
            roundScores
              .map((s) =>
                s >= 200
                  ? colorblind
                    ? '🟦'
                    : '🟩'
                  : s > 0
                    ? '🟨'
                    : colorblind
                      ? '🟧'
                      : '🟥'
              )
              .join(''),
          ],
          url: getGameShareUrl('climatedetective'),
        }),
      }
    : null;

  if (!current) return null;

  const content = (
    <div className="space-y-4">
      {/* Prompt Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <CloudSun className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span>
              {t.roundOf} {roundIdx + 1} / {rounds.length} ·{' '}
              {lang === 'nl'
                ? 'Welk weerstation hoort bij dit klimaatdiagram?'
                : 'Which climate station matches this climograph?'}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {!hintUsed && pickedId === null ? (
              <button
                type="button"
                onClick={() => setHintUsed(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#003082] hover:text-[#003082] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Toon Köppen-code & hoogte (-50 pt)'
                    : 'Show Köppen Code & Elevation (-50 pts)'}
                </span>
                <kbd className="hidden rounded border border-[#CBD5E1] bg-white px-1 py-0.5 font-mono text-[10px] text-[#64748B] dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#94A3B8] sm:inline">
                  H
                </kbd>
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#EEF3FA] px-3 py-1 font-mono text-xs font-semibold text-[#003082] dark:bg-[#1E2E4A] dark:text-[#FFC917]">
                <span>Köppen: {current.station.koppen}</span>
                <span>·</span>
                <span>
                  {lang === 'nl' ? 'Hoogte' : 'Elevation'}: {current.station.elevationM} m
                </span>
              </span>
            )}
          </div>
          {!singleRoundMode && (
            <div className="mt-2.5 flex items-center gap-1.5">
              {rounds.map((_, idx) => {
                const s = roundScores[idx];
                return (
                  <span
                    key={idx}
                    className={`h-2 w-7 rounded-full transition-colors ${
                      s === undefined
                        ? idx === roundIdx
                          ? 'bg-[#003082] dark:bg-[#FFC917]'
                          : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        : s >= 200
                          ? colorblind
                            ? 'bg-[#0072B2]'
                            : 'bg-[#0D9488]'
                          : s > 0
                            ? 'bg-[#F59E0B]'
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
                {totalScore}{' '}
                <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                  / {maxScore}
                </span>
              </div>
            </div>
          )}
          {pickedId !== null && !finished && !singleRoundMode && (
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

      {/* Walter-Lieth Climograph */}
      <WalterLiethClimograph
        station={current.station}
        lang={lang}
        colorblind={colorblind}
      />

      {/* 4 Station Choices */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {current.options.map((opt, idx) => {
          const isCorrect = opt.id === current.station.id;
          const isSelected = pickedId === opt.id;
          const revealed = pickedId !== null;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={revealed}
              onClick={() => handlePick(opt.id)}
              className={`flex items-center justify-between rounded-2xl border-2 bg-white px-5 py-4 text-left transition-all dark:bg-[#111B2E] ${
                !revealed
                  ? 'border-[#D4DCE6] hover:border-[#003082] hover:bg-[#F8FAFC] dark:border-[#243248] dark:hover:border-[#FFC917] dark:hover:bg-[#162238]'
                  : isCorrect
                    ? colorblind
                      ? 'border-[#0072B2] bg-[#EFF6FF] dark:bg-[#12263F]'
                      : 'border-[#0D9488] bg-[#F2FBF7] dark:bg-[#0F2A2A]'
                    : isSelected
                      ? colorblind
                        ? 'border-[#D55E00] bg-[#FFF7ED] dark:bg-[#2F1B12]'
                        : 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#2D1418]'
                      : 'border-[#E2E8F0] opacity-70 dark:border-[#1E2B40]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EEF3FA] font-mono text-xs font-bold text-[#003082] dark:bg-[#1E2E4A] dark:text-[#FFC917]">
                  {idx + 1}
                </span>
                <div>
                  <div className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {lang === 'nl' ? opt.nameNl : opt.nameEn}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl' ? opt.countryNl : opt.countryEn}
                  </div>
                </div>
              </div>

              {revealed && (
                <div className="flex items-center gap-1.5 text-right">
                  <span className="font-mono text-xs font-semibold text-[#526075] dark:text-[#CBD5E1]">
                    {opt.koppen}
                  </span>
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: goodColor }} />
                  ) : isSelected ? (
                    <XCircle className="h-5 w-5 shrink-0" style={{ color: badColor }} />
                  ) : null}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Educational Climate Reveal Footer */}
      {pickedId !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3EC] bg-white px-5 py-3 text-xs text-[#334155] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1]">
          <span>
            <strong className="text-[#003082] dark:text-[#FFC917]">
              {lang === 'nl' ? current.station.nameNl : current.station.nameEn}
            </strong>{' '}
            — {current.station.koppen} (
            {lang === 'nl' ? current.station.koppenDescNl : current.station.koppenDescEn}) ·{' '}
            {current.station.elevationM} m
          </span>
          <span className="font-mono text-[#64748B] tabular-nums dark:text-[#94A3B8]">
            {formatLat(current.station.lat)}, {formatLon(current.station.lon)}
          </span>
        </div>
      )}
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
