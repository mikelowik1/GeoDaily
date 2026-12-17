import React, { useMemo, useState } from 'react';
import { ArrowRight, HelpCircle, MapPin, TrainFront } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  buildEmojiShareCard,
  generateDutchStationRounds,
  scoreDutchStationDistance,
} from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { GameResultSummary, GameShell } from '../GameShell';
import { NlLeafletPinMap } from '../NlLeafletPinMap';
import { playBullseye, playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl, getRoundScoreEmoji } from '../../utils/shareUtils';

interface StationPinpointerGameProps {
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
}

interface StationRoundResult {
  stationName: string;
  province: string;
  pinLon: number;
  pinLat: number;
  distanceKm: number;
  score: number;
}

export const StationPinpointerGame: React.FC<StationPinpointerGameProps> = ({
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
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  const displayIdx = finished && reviewIdx !== null ? reviewIdx : roundIdx;
  const currentStation = stations[displayIdx];
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const handleLockPin = () => {
    const activeStation = stations[roundIdx];
    if (!pinCoords || revealed || !activeStation) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, activeStation.lat, activeStation.lon);
    const roundScore = scoreDutchStationDistance(distanceKm, hardMode ? false : hintUsed);

    if (distanceKm <= 10) playBullseye(soundEnabled);
    else if (roundScore >= 140) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const nextResults: StationRoundResult[] = [
      ...results,
      {
        stationName: activeStation.name,
        province: activeStation.province,
        pinLon,
        pinLat,
        distanceKm,
        score: roundScore,
      },
    ];
    setResults(nextResults);

    if (roundIdx === stations.length - 1) {
      setFinished(true);
      setReviewIdx(roundIdx);
      const total = nextResults.reduce((s, r) => s + r.score, 0);
      const max = stations.length * 200;
      const rows = nextResults.map((r, i) => {
        const icon = getRoundScoreEmoji(r.score, colorblind, 200);
        return `R${i + 1} ${icon} ${r.distanceKm} km (${r.score})`;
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
      if (!revealed && !hintUsed && !hardMode) setHintUsed(true);
    },
  });

  const displayPin: [number, number] | null =
    finished && results[displayIdx]
      ? [results[displayIdx].pinLon, results[displayIdx].pinLat]
      : pinCoords;
  const currentDistance =
    finished && results[displayIdx]
      ? results[displayIdx].distanceKm
      : pinCoords && currentStation
        ? haversineKm(pinCoords[1], pinCoords[0], currentStation.lat, currentStation.lon)
        : 0;
  const currentRoundScore =
    finished && results[displayIdx]
      ? results[displayIdx].score
      : pinCoords
        ? scoreDutchStationDistance(currentDistance, hardMode ? false : hintUsed)
        : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = stations.length * 200;
  const avgDistance =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.distanceKm, 0) / results.length)
      : 0;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  const spoilerFreeRows = results.map((r, i) => {
    const icon = getRoundScoreEmoji(r.score, colorblind, 200);
    return `R${i + 1} ${icon} ${r.distanceKm} km (${r.score})`;
  });

  const summary: GameResultSummary | null = finished
    ? {
        score: totalScore,
        maxScore,
        headline:
          totalScore >= 760
            ? lang === 'nl'
              ? 'NS Spoorwegkaart-Meester!'
              : 'Dutch Rail Cartographer!'
            : lang === 'nl'
              ? '5 NS-Stations Geprikt'
              : '5 NS Stations Pinpointed',
        subline:
          lang === 'nl'
            ? `Gemiddelde afwijking: ${avgDistance} km over ${stations.length} stations.`
            : `Average miss: ${avgDistance} km across ${stations.length} stations.`,
        details: [
          {
            label: lang === 'nl' ? 'Gem. afstand' : 'Avg distance',
            value: `${avgDistance} km`,
          },
        ],
        emojiPreviewRows: spoilerFreeRows,
        shareText: buildEmojiShareCard({
          gameName: `${lang === 'nl' ? 'NS Station Prikker' : 'NS Station Pinpointer'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: spoilerFreeRows,
          url: getGameShareUrl('stationpinpointer'),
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
      hardMode={hardMode}
      hardModeLocked={hardModeLocked}
      onToggleHardMode={onToggleHardMode}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Real Label-Free Leaflet Map with Unlabeled NS Rail Corridors */}
        <div className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#EAF1F8] lg:col-span-7 dark:border-[#243247] dark:bg-[#0F1E33]">
          <NlLeafletPinMap
            lang={lang}
            defaultStyle="positron"
            showRailOverlay={!hardMode || revealed}
            pinCoords={displayPin}
            targetCoords={[currentStation.lon, currentStation.lat]}
            targetLabel={currentStation.name}
            revealed={revealed || finished}
            resetKey={`${seed}-${displayIdx}`}
            userPinColor={userPinColor}
            targetPinColor={targetPinColor}
            onPickCoords={(coords) => {
              if (!revealed && !finished) setPinCoords(coords);
            }}
            ariaLabel={
              lang === 'nl'
                ? 'Blinde spoorwegkaart van Nederland om NS-stations te prikken'
                : 'Label-free Netherlands rail map for pinpointing NS stations'
            }
            testId="stationpinpointer-map"
          />
        </div>

        {/* Station Prompt & Score Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-6 lg:col-span-5 dark:border-[#243247] dark:bg-[#111B2E]">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <TrainFront className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
                {t.roundOf} {displayIdx + 1} / {stations.length}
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

            {!revealed && !hintUsed && !hardMode && (
              <button
                type="button"
                onClick={() => setHintUsed(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#526075] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-[#93C5FD]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Toon provinciehint (-20 pt)'
                    : 'Show province hint (-20 pts)'}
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
                    +{currentRoundScore} {lang === 'nl' ? 'pt' : 'pts'}
                  </span>
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                  {currentDistance} km
                </div>
              </div>
            )}

            {/* Completed Rounds History (clickable after finish to inspect on map) */}
            {results.length > 0 && (
              <div className="mt-5 space-y-1.5">
                {finished && (
                  <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? 'Klik op een ronde om je pin op de kaart te bekijken'
                      : 'Click any round to inspect your pin on the map'}
                  </div>
                )}
                {results.map((r, i) => {
                  const isActiveReview = finished && displayIdx === i;
                  return (
                    <button
                      key={`${r.stationName}-${i}`}
                      type="button"
                      disabled={!finished}
                      onClick={() => finished && setReviewIdx(i)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        isActiveReview
                          ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#172742]'
                          : 'border-[#E2E7EE] bg-[#F7F8FA] dark:border-[#243247] dark:bg-[#0B1220]'
                      } ${finished ? 'cursor-pointer hover:border-[#003082]/60 dark:hover:border-[#60A5FA]/60' : 'cursor-default'}`}
                    >
                      <span className="font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                        {i + 1}. {r.stationName}
                      </span>
                      <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                        {r.distanceKm} km · <strong className="text-[#003082] dark:text-[#93C5FD]">{r.score}</strong>
                      </span>
                    </button>
                  );
                })}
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
