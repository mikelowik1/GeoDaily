import React, { useMemo, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  RegionFilter,
  buildEmojiShareCard,
  generatePinpointerCities,
  scorePinpointDistance,
} from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { GameResultSummary, GameShell } from '../GameShell';
import { WorldLeafletPinMap } from '../WorldLeafletPinMap';
import { playBullseye, playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl, getRoundScoreEmoji } from '../../utils/shareUtils';

interface MapPinpointerGameProps {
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
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  const displayIdx = finished && reviewIdx !== null ? reviewIdx : roundIdx;
  const currentCity = cities[displayIdx];
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const handleLockPin = () => {
    const activeCity = cities[roundIdx];
    if (!pinCoords || revealed || !activeCity) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, activeCity.lat, activeCity.lon);
    const rawScore = scorePinpointDistance(distanceKm, region);
    const score = singleRoundMode ? rawScore * 5 : rawScore;

    if (distanceKm <= 50) playBullseye(soundEnabled);
    else if (rawScore >= 130) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);

    if (singleRoundMode && onMultiplayerSubmit) {
      onMultiplayerSubmit({ pinLat, pinLon, distanceKm, score });
      return;
    }

    const entry: PinRoundResult = {
      cityName: lang === 'nl' ? activeCity.nameNl : activeCity.nameEn,
      pinLat,
      pinLon,
      distanceKm,
      score,
    };
    const next = [...results, entry];
    setResults(next);

    if (roundIdx === cities.length - 1) {
      setFinished(true);
      setReviewIdx(roundIdx);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = cities.length * 200;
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
    onEnter: () => {
      if (!revealed && pinCoords) handleLockPin();
      else if (revealed && !singleRoundMode && !finished) handleNext();
    },
  });

  const displayPin: [number, number] | null =
    finished && results[displayIdx]
      ? [results[displayIdx].pinLon, results[displayIdx].pinLat]
      : pinCoords;
  const currentDistance =
    finished && results[displayIdx]
      ? results[displayIdx].distanceKm
      : pinCoords && currentCity
        ? haversineKm(pinCoords[1], pinCoords[0], currentCity.lat, currentCity.lon)
        : 0;
  const currentRoundScore =
    finished && results[displayIdx]
      ? results[displayIdx].score
      : pinCoords
        ? scorePinpointDistance(currentDistance, region) * (singleRoundMode ? 5 : 1)
        : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = cities.length * 200;
  const avgDistance =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.distanceKm, 0) / results.length)
      : 0;

  const shareRows = results.map((r, i) => {
    const icon = getRoundScoreEmoji(r.score, colorblind, 200);
    return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km (${r.score})`;
  });

  const summary: GameResultSummary | null =
    finished && !singleRoundMode
      ? {
          score: totalScore,
          maxScore,
          headline:
            totalScore >= 760
              ? lang === 'nl'
                ? 'Scherpe Cartograaf!'
                : 'Pinpoint Cartographer!'
              : lang === 'nl'
                ? '5 Steden Gelokaliseerd'
                : '5 Cities Pinpointed',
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
            gameName: `${lang === 'nl' ? 'Kaartprikker' : 'Map Pinpointer'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
            dateLabel: modeLabel,
            score: totalScore,
            maxScore,
            rows: shareRows,
            url: getGameShareUrl('pinpointer'),
          }),
        }
      : null;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  if (!currentCity) return null;

  const cityName = lang === 'nl' ? currentCity.nameNl : currentCity.nameEn;
  const countryName = lang === 'nl' ? currentCity.countryNl : currentCity.countryEn;

  const body = (
    <div className="space-y-4">
      {/* Target City Prompt Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243247] dark:bg-[#111B2E]">
        <div>
          <div className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            {t.roundOf} {displayIdx + 1} / {cities.length} ·{' '}
            {finished
              ? lang === 'nl'
                ? 'Klik op een ronde hieronder om je pin te bekijken'
                : 'Click a round below to inspect your pin'
              : lang === 'nl'
                ? 'Klik op de kaart om je pin te plaatsen'
                : 'Click the map to drop your pin'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <h2 className="font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
              {cityName}
            </h2>
            {(!hardMode || revealed) && (
              <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">{countryName}</span>
            )}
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

      {/* Crisp Label-Free CARTO Leaflet World Map */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243247] dark:bg-[#0F1E33]">
        <WorldLeafletPinMap
          lang={lang}
          region={region}
          defaultStyle="voyager"
          allowStyleToggle={true}
          showEquator={false}
          pinCoords={displayPin}
          targetCoords={[currentCity.lon, currentCity.lat]}
          targetLabel={`${cityName}, ${countryName}`}
          revealed={revealed || finished}
          resetKey={`${seed}-${region}-${displayIdx}`}
          userPinColor={userPinColor}
          targetPinColor={targetPinColor}
          onPickCoords={(coords) => {
            if (!revealed && !finished) setPinCoords(coords);
          }}
          ariaLabel="Label-free CARTO world map for dropping city pins"
          testId="pinpointer-map"
        />

        {(revealed || finished) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] bg-white px-5 py-3 text-sm dark:border-[#243247] dark:bg-[#111B2E]">
            <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
              {lang === 'nl' ? 'Afstand tot werkelijke stad:' : 'Distance to true city:'}{' '}
              <strong className="font-mono text-[#003082] tabular-nums dark:text-[#93C5FD]">
                {currentDistance.toLocaleString()} km
              </strong>
            </span>
            <span className="font-mono font-bold text-[#0D9488] tabular-nums dark:text-[#5EEAD4]">
              +{currentRoundScore} {lang === 'nl' ? 'pt' : 'pts'}
            </span>
          </div>
        )}
      </div>

      {/* Round Progress & Interactive Post-Game Review Strip */}
      {results.length > 0 && !singleRoundMode && (
        <div className="flex flex-wrap items-center gap-2">
          {results.map((r, i) => {
            const isSelected = finished && displayIdx === i;
            return (
              <button
                key={`${r.cityName}-${i}`}
                type="button"
                disabled={!finished}
                onClick={() => finished && setReviewIdx(i)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#172742]'
                    : 'border-[#E2E7EE] bg-white dark:border-[#243247] dark:bg-[#111B2E]'
                } ${finished ? 'cursor-pointer hover:border-[#003082]/60 dark:hover:border-[#60A5FA]/60' : 'cursor-default'}`}
              >
                <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                  R{i + 1}: {r.cityName}
                </span>
                <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                  {r.distanceKm.toLocaleString()} km
                </span>
                <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                  {r.score}
                </span>
              </button>
            );
          })}
        </div>
      )}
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
      hardMode={hardMode}
      hardModeLocked={hardModeLocked}
      onToggleHardMode={onToggleHardMode}
    >
      {body}
    </GameShell>
  );
};
