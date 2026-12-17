import React, { useMemo, useState } from 'react';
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
import { GameResultSummary, GameShell } from '../GameShell';
import { WorldLeafletPinMap } from '../WorldLeafletPinMap';
import { playBullseye, playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl, getRoundScoreEmoji } from '../../utils/shareUtils';

interface AntipodeGameProps {
  seed: string;
  modeLabel: string;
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
  pinLon: number;
  pinLat: number;
  distanceKm: number;
  score: number;
}

export const AntipodeGame: React.FC<AntipodeGameProps> = ({
  seed,
  modeLabel,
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
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  const displayIdx = finished && reviewIdx !== null ? reviewIdx : roundIdx;
  const current = rounds[displayIdx];
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const handleLockPin = () => {
    const activeRound = rounds[roundIdx];
    if (!pinCoords || revealed || !activeRound) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, activeRound.antipodeLat, activeRound.antipodeLon);
    const rawScore = scoreAntipodeDistance(distanceKm);
    const score = singleRoundMode ? rawScore * 5 : rawScore;

    if (distanceKm <= 100) playBullseye(soundEnabled);
    else if (rawScore >= 130) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const entry: AntipodeRoundResult = {
      originName: lang === 'nl' ? activeRound.origin.nameNl : activeRound.origin.nameEn,
      pinLon,
      pinLat,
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
        label: lang === 'nl' ? activeRound.origin.nameNl : activeRound.origin.nameEn,
      });
      return;
    }

    if (roundIdx === rounds.length - 1) {
      setFinished(true);
      setReviewIdx(roundIdx);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = rounds.length * 200;
      const emojiRows = next.map((r, i) => {
        const icon = getRoundScoreEmoji(r.score, colorblind, 200);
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

  const displayPin: [number, number] | null =
    finished && results[displayIdx]
      ? [results[displayIdx].pinLon, results[displayIdx].pinLat]
      : pinCoords;
  const currentDistance =
    finished && results[displayIdx]
      ? results[displayIdx].distanceKm
      : pinCoords && current
        ? haversineKm(pinCoords[1], pinCoords[0], current.antipodeLat, current.antipodeLon)
        : 0;
  const currentRoundScore =
    finished && results[displayIdx]
      ? results[displayIdx].score
      : pinCoords
        ? scoreAntipodeDistance(currentDistance) * (singleRoundMode ? 5 : 1)
        : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = rounds.length * 200;
  const avgDistance =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.distanceKm, 0) / results.length)
      : 0;

  const shareRows = results.map((r, i) => {
    const icon = getRoundScoreEmoji(r.score, colorblind, 200);
    return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km (${r.score})`;
  });

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 760
            ? lang === 'nl'
              ? '3D-Aardbol Meester!'
              : '3D Globe Navigator!'
            : lang === 'nl'
              ? '5 Tegenvoeters Gevonden'
              : '5 Antipodes Mapped',
        subline:
          lang === 'nl'
            ? `Gemiddelde afwijking: ${avgDistance.toLocaleString('nl-NL')} km.`
            : `Average miss: ${avgDistance.toLocaleString()} km.`,
        details: [
          {
            label: lang === 'nl' ? 'Gem. afstand' : 'Avg distance',
            value: `${avgDistance.toLocaleString()} km`,
          },
        ],
        emojiPreviewRows: shareRows,
        shareText: buildEmojiShareCard({
          gameName: `${lang === 'nl' ? 'Tegenvoeter Jager' : 'Antipode Hunter'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: shareRows,
          url: getGameShareUrl('antipode'),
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
              {t.roundOf} {displayIdx + 1} / {rounds.length} ·{' '}
              {lang === 'nl'
                ? 'Graaf recht door de aarde — waar kom je boven?'
                : 'Tunnel straight through Earth’s center — where do you emerge?'}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-2xl font-bold text-[#003082] dark:text-[#FFC917]">
              {originName}
            </h2>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">{originCountry}</span>
            {(!hardMode || revealed) && (
              <span className="rounded-md bg-[#EEF3FA] px-2 py-0.5 font-mono text-xs font-semibold text-[#003082] tabular-nums dark:bg-[#1E2E4A] dark:text-[#E2E8F0]">
                {formatLat(current.origin.lat)}, {formatLon(current.origin.lon)}
              </span>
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

      {/* Crisp Label-Free CARTO Leaflet World Map */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243248] dark:bg-[#0E1E36]">
        <WorldLeafletPinMap
          lang={lang}
          region="World"
          defaultStyle="voyager"
          allowStyleToggle={true}
          showEquator={!hardMode}
          showPrimeMeridian={!hardMode}
          originCoords={[current.origin.lon, current.origin.lat]}
          originLabel={originName}
          originPinColor="#003082"
          pinCoords={displayPin}
          targetCoords={[current.antipodeLon, current.antipodeLat]}
          targetLabel={lang === 'nl' ? 'Tegenvoeter' : 'Antipode'}
          revealed={revealed || finished}
          resetKey={`${seed}-${displayIdx}`}
          userPinColor={userPinColor}
          targetPinColor={targetPinColor}
          onPickCoords={(coords) => {
            if (!revealed && !finished) setPinCoords(coords);
          }}
          ariaLabel="Label-free CARTO global map for finding the exact antipode of the pinned origin city"
          testId="antipode-map"
        />

        {/* Compact Map Legend / Reveal Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243248] dark:bg-[#111B2E]">
          {revealed || finished ? (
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
              <span className="font-mono font-bold tabular-nums" style={{ color: targetPinColor }}>
                +{currentRoundScore} {lang === 'nl' ? 'pt' : 'pts'}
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
              {!hardMode && (
                <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl'
                    ? 'Tip: keer Noord/Zuid om en schuif 180° in lengtegraad'
                    : 'Tip: flip North/South latitude and shift 180° in longitude'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Round Progress & Post-Game Review Strip */}
      {results.length > 0 && !singleRoundMode && (
        <div className="flex flex-wrap items-center gap-2">
          {results.map((r, i) => {
            const isSelected = finished && displayIdx === i;
            return (
              <button
                key={`${r.originName}-${i}`}
                type="button"
                disabled={!finished}
                onClick={() => finished && setReviewIdx(i)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#172742]'
                    : 'border-[#E2E7EE] bg-white dark:border-[#243248] dark:bg-[#111B2E]'
                } ${finished ? 'cursor-pointer hover:border-[#003082]/60 dark:hover:border-[#60A5FA]/60' : 'cursor-default'}`}
              >
                <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  R{i + 1}: {r.originName}
                </span>
                <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                  {r.distanceKm.toLocaleString()} km
                </span>
                <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                  {r.score}
                </span>
              </button>
            );
          })}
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
      hardMode={hardMode}
      hardModeLocked={hardModeLocked}
      onToggleHardMode={onToggleHardMode}
    >
      {content}
    </GameShell>
  );
};
