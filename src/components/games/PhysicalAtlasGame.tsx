import React, { useMemo, useState } from 'react';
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
import { GameResultSummary, GameShell } from '../GameShell';
import { WorldLeafletPinMap } from '../WorldLeafletPinMap';
import { playBullseye, playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl, getRoundScoreEmoji } from '../../utils/shareUtils';

interface PhysicalAtlasGameProps {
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
    label?: string;
  }) => void;
}

interface FeatureRoundResult {
  featureName: string;
  pinLon: number;
  pinLat: number;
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
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  const displayIdx = finished && reviewIdx !== null ? reviewIdx : roundIdx;
  const current = features[displayIdx];
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const handleLockPin = () => {
    const activeFeature = features[roundIdx];
    if (!pinCoords || revealed || !activeFeature) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, activeFeature.lat, activeFeature.lon);
    const effectiveHint = hardMode ? false : hintUsed;
    const rawScore = scorePhysicalFeatureDistance(distanceKm, region, effectiveHint);
    const score = singleRoundMode ? rawScore * 5 : rawScore;

    if (distanceKm <= 60) playBullseye(soundEnabled);
    else if (rawScore >= 130) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const entry: FeatureRoundResult = {
      featureName: lang === 'nl' ? activeFeature.nameNl : activeFeature.nameEn,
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
        label: lang === 'nl' ? activeFeature.nameNl : activeFeature.nameEn,
      });
      return;
    }

    if (roundIdx === features.length - 1) {
      setFinished(true);
      setReviewIdx(roundIdx);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = features.length * 200;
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
    setHintUsed(false);
    setRevealed(false);
  };

  useGameHotkeys({
    enabled: !finished,
    onHint: !hintUsed && !revealed && !hardMode ? () => setHintUsed(true) : undefined,
    onEnter: !revealed
      ? pinCoords
        ? handleLockPin
        : undefined
      : !singleRoundMode && roundIdx < features.length - 1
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
        ? haversineKm(pinCoords[1], pinCoords[0], current.lat, current.lon)
        : 0;
  const currentRoundScore =
    finished && results[displayIdx]
      ? results[displayIdx].score
      : pinCoords
        ? scorePhysicalFeatureDistance(currentDistance, region, hardMode ? false : hintUsed) *
          (singleRoundMode ? 5 : 1)
        : 0;

  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = features.length * 200;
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
              ? 'Fysisch Geograaf!'
              : 'Physical Geography Ace!'
            : lang === 'nl'
              ? '5 Natuurfenomenen Geprikt'
              : '5 Physical Features Located',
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
        didYouKnow: current ? (lang === 'nl' ? current.hintNl : current.hintEn) : undefined,
        emojiPreviewRows: shareRows,
        shareText: buildEmojiShareCard({
          gameName: `${lang === 'nl' ? 'Fysische Atlas' : 'Physical Atlas'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
          dateLabel: modeLabel,
          score: totalScore,
          maxScore,
          rows: shareRows,
          url: getGameShareUrl('physicalatlas'),
        }),
      }
    : null;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  if (!current) return null;

  const catLabel = CATEGORY_LABELS[current.category][lang];
  const featureName = lang === 'nl' ? current.nameNl : current.nameEn;

  const content = (
    <div className="space-y-4">
      {/* Prompt Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <Mountain className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
            <span>
              {t.roundOf} {displayIdx + 1} / {features.length}
            </span>
            <span className="rounded-md bg-[#EEF3FA] px-2 py-0.5 font-semibold text-[#003082] dark:bg-[#1E2E4A] dark:text-[#FFC917]">
              {catLabel}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
            {featureName}
          </h2>
          <div className="mt-1.5">
            {!revealed && !hintUsed && !hardMode ? (
              <button
                type="button"
                onClick={() => setHintUsed(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#003082] hover:text-[#003082] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'nl'
                    ? 'Toon fysische hint (-20 pt)'
                    : 'Show physical clue (-20 pts)'}
                </span>
              </button>
            ) : revealed || (hintUsed && !hardMode) ? (
              <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                {lang === 'nl' ? current.hintNl : current.hintEn}
              </p>
            ) : null}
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

      {/* Crisp Label-Free CARTO Leaflet Physical Map */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DDE9F5] dark:border-[#243248] dark:bg-[#0E1E36]">
        <WorldLeafletPinMap
          lang={lang}
          region={region}
          defaultStyle="voyager"
          allowStyleToggle={true}
          showEquator={region !== 'Europe' && !hardMode}
          showTropics={region !== 'Europe' && !hardMode}
          pinCoords={displayPin}
          targetCoords={[current.lon, current.lat]}
          targetLabel={featureName}
          revealed={revealed || finished}
          resetKey={`${seed}-${region}-${displayIdx}`}
          userPinColor={userPinColor}
          targetPinColor={targetPinColor}
          onPickCoords={(coords) => {
            if (!revealed && !finished) setPinCoords(coords);
          }}
          ariaLabel="Label-free CARTO map for locating physical geography features"
          testId="physicalatlas-map"
        />

        {(revealed || finished) && (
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
            <span className="font-mono font-bold tabular-nums" style={{ color: targetPinColor }}>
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
                key={`${r.featureName}-${i}`}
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
                  R{i + 1}: {r.featureName}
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
