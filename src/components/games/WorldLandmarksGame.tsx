import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, HelpCircle, Landmark, MapPin } from 'lucide-react';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  LandmarkCategory,
  generateLandmarkRounds,
  scoreLandmarkDistance,
} from '../../data/worldLandmarksData';
import { RegionFilter, buildEmojiShareCard } from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { formatLat, formatLon } from '../../engine/realGeoLogic';
import { GameResultSummary, GameShell } from '../GameShell';
import { WorldLeafletPinMap } from '../WorldLeafletPinMap';
import { playBullseye, playMiss, playSuccess } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { recordCountryMastery } from '../../utils/passportStorage';

interface WorldLandmarksGameProps {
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

interface LandmarkRoundResult {
  name: string;
  country: string;
  distanceKm: number;
  score: number;
}

const CATEGORY_LABELS: Record<LandmarkCategory, { en: string; nl: string }> = {
  ancient: { en: 'Ancient Wonder & Heritage', nl: 'Antiek Wereldwonder & Erfgoed' },
  monument: { en: 'Iconic Monument', nl: 'Iconisch Monument' },
  natural: { en: 'Natural Wonder', nl: 'Natuurwonder' },
  engineering: { en: 'Engineering Marvel', nl: 'Bouwkundig Meesterwerk' },
};

export const WorldLandmarksGame: React.FC<WorldLandmarksGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'landmarks')!;

  const landmarks = useMemo(
    () => generateLandmarkRounds(seed, singleRoundMode ? 1 : 5, region),
    [seed, region, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<LandmarkRoundResult[]>([]);
  const [finished, setFinished] = useState(false);

  const current = landmarks[roundIdx];
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const handleLockPin = () => {
    if (!pinCoords || revealed || !current) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, current.lat, current.lon);
    const effectiveHint = hardMode ? false : hintUsed;
    const score = scoreLandmarkDistance(distanceKm, region, effectiveHint);

    if (distanceKm <= 50) playBullseye(soundEnabled);
    else if (score >= 650) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    if (score >= 650) {
      recordCountryMastery(current.countryIso2, 'landmarks');
    }

    setRevealed(true);
    const entry: LandmarkRoundResult = {
      name: lang === 'nl' ? current.nameNl : current.nameEn,
      country: lang === 'nl' ? current.countryNl : current.countryEn,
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
        label: entry.name,
      });
      return;
    }

    if (roundIdx === landmarks.length - 1) {
      setFinished(true);
      const total = next.reduce((s, r) => s + r.score, 0);
      const max = landmarks.length * 1000;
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
    setHintUsed(false);
    setRevealed(false);
  };

  useGameHotkeys({
    enabled: !finished,
    onEnter: () => {
      if (!revealed && pinCoords) handleLockPin();
      else if (revealed && !singleRoundMode && !finished) handleNext();
    },
    onHint: () => {
      if (!revealed && !hintUsed && !hardMode) setHintUsed(true);
    },
  });

  const lastResult = results[results.length - 1];
  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const avgDistance =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.distanceKm, 0) / results.length)
      : 0;

  const userPinColor = colorblind ? '#E69F00' : '#D97706';
  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';

  const summary: GameResultSummary | null =
    finished && !singleRoundMode
      ? {
          score: totalScore,
          maxScore: landmarks.length * 1000,
          headline:
            totalScore >= 4000
              ? lang === 'nl'
                ? 'Werelderfgoed-expert!'
                : 'World Heritage Master!'
              : lang === 'nl'
                ? 'Alle 5 wereldwonderen geprikt'
                : 'All 5 World Landmarks Pinpointed',
          subline:
            lang === 'nl'
              ? `Gemiddelde afwijking: ${avgDistance.toLocaleString()} km`
              : `Average miss: ${avgDistance.toLocaleString()} km`,
          emojiPreviewRows: results.map((r, i) => {
            const icon =
              r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
            return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km (${r.score})`;
          }),
          details: [
            {
              label: lang === 'nl' ? 'Gem. afstand' : 'Avg distance',
              value: `${avgDistance.toLocaleString()} km`,
            },
          ],
          didYouKnow: current ? (lang === 'nl' ? current.factNl : current.factEn) : undefined,
          shareText: buildEmojiShareCard({
            gameName: `${lang === 'nl' ? 'Wereldwonderen' : 'World Landmarks'}${hardMode ? ' 🔥 Hard' : ''}`,
            dateLabel: modeLabel,
            score: totalScore,
            maxScore: landmarks.length * 1000,
            rows: results.map((r, i) => {
              const icon =
                r.score >= 850 ? '🎯' : r.score >= 600 ? '🟩' : r.score >= 300 ? '🟨' : '🟥';
              return `R${i + 1} ${icon} ${r.distanceKm.toLocaleString()} km (${r.score})`;
            }),
          }),
        }
      : null;

  if (!current) return null;

  const targetName = lang === 'nl' ? current.nameNl : current.nameEn;
  const targetCountry = lang === 'nl' ? current.countryNl : current.countryEn;

  const body = (
    <div className="space-y-5">
      {/* Prompt Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4DCE6] bg-white px-5 py-4 dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span>
              {t.roundOf} {roundIdx + 1} / {landmarks.length}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 rounded bg-[#EEF3FA] px-2 py-0.5 text-[11px] font-semibold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
              <Landmark className="h-3 w-3" aria-hidden="true" />
              {lang === 'nl'
                ? CATEGORY_LABELS[current.category].nl
                : CATEGORY_LABELS[current.category].en}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F1B2D] sm:text-2xl dark:text-[#F1F5F9]">
            {targetName}
          </h2>
          {!hardMode && (
            <p className="text-xs text-[#526075] dark:text-[#94A3B8]">
              {lang === 'nl' ? current.eraNl : current.eraEn}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!revealed && !hintUsed && !hardMode && (
            <button
              type="button"
              onClick={() => setHintUsed(true)}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#CBD5E1] dark:hover:bg-[#1E2E4A]"
            >
              <HelpCircle className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Landhint (-150 pnt)' : 'Country Hint (-150 pts)'}</span>
            </button>
          )}

          {!revealed && (
            <button
              type="button"
              disabled={!pinCoords}
              onClick={handleLockPin}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#eab60e]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Bevestig Pin' : 'Lock Pin'}</span>
            </button>
          )}

          {revealed && !singleRoundMode && !finished && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#F5B700] px-5 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#E0A700]"
            >
              <span>{t.nextRound}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Country Hint */}
      {hintUsed && !hardMode && !revealed && (
        <div className="flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F2F7FF] px-4 py-2.5 text-xs font-medium text-[#003082] dark:border-[#1E3A5F] dark:bg-[#0F213B] dark:text-[#93C5FD]">
          <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lang === 'nl'
              ? `Hint: Gelegen in ${targetCountry} (${current.continent}).`
              : `Hint: Located in ${targetCountry} (${current.continent}).`}
          </span>
        </div>
      )}

      {/* Label-Free CARTO Leaflet World Map */}
      <div className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-white shadow-sm dark:border-[#243248] dark:bg-[#111B2E]">
        <WorldLeafletPinMap
          lang={lang}
          region={region}
          defaultStyle="voyager"
          allowStyleToggle={true}
          showEquator={!hardMode}
          pinCoords={pinCoords}
          targetCoords={[current.lon, current.lat]}
          targetLabel={targetName}
          revealed={revealed}
          resetKey={`${seed}-${roundIdx}`}
          userPinColor={userPinColor}
          targetPinColor={targetPinColor}
          onPickCoords={setPinCoords}
          ariaLabel={
            lang === 'nl'
              ? 'Blinde wereldkaart voor Wereldwonderen'
              : 'Label-free world map for World Landmarks'
          }
          testId="landmarks-leaflet-map"
        />

        {/* Round Reveal Bar */}
        {revealed && lastResult && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E7EE] bg-[#F8FAFC] px-5 py-3.5 dark:border-[#243248] dark:bg-[#0D1627]">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                <span>{targetName}</span>
                <span className="text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
                  · {targetCountry} ({formatLat(current.lat)}, {formatLon(current.lon)})
                </span>
              </div>
              <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                {lang === 'nl' ? current.factNl : current.factEn}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'nl' ? 'Afstand' : 'Distance'}
                </div>
                <div className="font-mono text-base font-bold text-[#0F1B2D] tabular-nums dark:text-white">
                  {lastResult.distanceKm.toLocaleString()} km
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Score</div>
                <div className="font-mono text-base font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                  +{lastResult.score}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Round Progress Strip */}
      {results.length > 0 && !singleRoundMode && (
        <div className="flex flex-wrap items-center gap-2">
          {results.map((r, i) => (
            <div
              key={`${r.name}-${i}`}
              className="flex items-center gap-2 rounded-lg border border-[#E2E7EE] bg-white px-3 py-1.5 text-xs dark:border-[#243248] dark:bg-[#111B2E]"
            >
              <span className="font-semibold text-[#0F1B2D] dark:text-[#F1F5F9]">
                R{i + 1}: {r.name}
              </span>
              <span className="font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                {r.distanceKm.toLocaleString()} km
              </span>
              <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#FFC917]">
                {r.score}
              </span>
            </div>
          ))}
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
