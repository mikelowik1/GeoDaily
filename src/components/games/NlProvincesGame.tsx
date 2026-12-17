import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  HelpCircle,
  Lightbulb,
  MapPin,
  X,
} from 'lucide-react';
import {
  DutchProvinceId,
  NL_PROVINCES,
  NL_PROVINCE_BY_ID,
} from '../../data/nlProvincesData';
import { GAMES_CATALOG, Lang, UI_TEXT } from '../../data/i18n';
import {
  buildEmojiShareCard,
  generateNlProvinceRounds,
  scoreNlProvinceRound,
} from '../../engine/gameLogic';
import { haversineKm } from '../../engine/geoMath';
import { GameResultSummary, GameShell } from '../GameShell';
import { NlLeafletPinMap } from '../NlLeafletPinMap';
import { playBullseye, playMiss, playSuccess, playTick } from '../../utils/sound';
import { useGameHotkeys } from '../../hooks/useGameHotkeys';
import { getGameShareUrl, getRoundScoreEmoji } from '../../utils/shareUtils';

interface NlProvincesGameProps {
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
  gauntletProgress?: {
    current: number;
    total: number;
    label?: string;
    nextLabel?: string;
  } | null;
  statsSummary?: { played: number; avgScore: number; bestScore: number };
  singleRoundMode?: boolean;
  onMultiplayerSubmit?: (score: number, detail: string) => void;
}

interface NlProvinceRoundResult {
  cityName: string;
  provinceName: string;
  selectedProvinceId: DutchProvinceId;
  provinceCorrect: boolean;
  pinLon: number;
  pinLat: number;
  distanceKm: number;
  provinceScore: number;
  pinScore: number;
  score: number;
  hintUsed: boolean;
}

export const NlProvincesGame: React.FC<NlProvincesGameProps> = ({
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
  const meta = GAMES_CATALOG.find((g) => g.id === 'nlprovinces')!;
  const cities = useMemo(
    () => generateNlProvinceRounds(seed, singleRoundMode ? 1 : 5),
    [seed, singleRoundMode]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedProvince, setSelectedProvince] = useState<DutchProvinceId | null>(null);
  const [pinCoords, setPinCoords] = useState<[number, number] | null>(null); // [lon, lat]
  const [hintUsed, setHintUsed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<NlProvinceRoundResult[]>([]);
  const [finished, setFinished] = useState(false);
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);

  const displayIdx = finished && reviewIdx !== null ? reviewIdx : roundIdx;
  const currentCity = cities[displayIdx];
  const correctProvince = currentCity ? NL_PROVINCE_BY_ID.get(currentCity.provinceId) : undefined;
  const hardModeLocked = roundIdx > 0 || revealed || results.length > 0;

  const canSubmit = Boolean(selectedProvince && pinCoords && !revealed && cities[roundIdx]);

  const handleConfirm = () => {
    const activeCity = cities[roundIdx];
    if (!selectedProvince || !pinCoords || revealed || !activeCity) return;
    const [pinLon, pinLat] = pinCoords;
    const distanceKm = haversineKm(pinLat, pinLon, activeCity.lat, activeCity.lon);
    const provinceCorrect = selectedProvince === activeCity.provinceId;
    const effectiveHint = hardMode ? false : hintUsed;
    const breakdown = scoreNlProvinceRound(provinceCorrect, distanceKm, effectiveHint);
    const roundScore = singleRoundMode ? breakdown.totalScore * 5 : breakdown.totalScore;

    if (provinceCorrect && distanceKm <= 10) playBullseye(soundEnabled);
    else if (breakdown.totalScore >= 140) playSuccess(soundEnabled);
    else playMiss(soundEnabled);

    setRevealed(true);
    const cityLabel = lang === 'nl' ? activeCity.nameNl : activeCity.nameEn;
    const activeProv = NL_PROVINCE_BY_ID.get(activeCity.provinceId);
    const provLabel = activeProv
      ? lang === 'nl'
        ? activeProv.nameNl
        : activeProv.nameEn
      : activeCity.provinceId;

    const nextResults: NlProvinceRoundResult[] = [
      ...results,
      {
        cityName: cityLabel,
        provinceName: provLabel,
        selectedProvinceId: selectedProvince,
        provinceCorrect,
        pinLon,
        pinLat,
        distanceKm,
        provinceScore: singleRoundMode ? breakdown.provinceScore * 5 : breakdown.provinceScore,
        pinScore: singleRoundMode ? breakdown.pinScore * 5 : breakdown.pinScore,
        score: roundScore,
        hintUsed: effectiveHint,
      },
    ];
    setResults(nextResults);

    if (singleRoundMode) {
      onMultiplayerSubmit?.(
        roundScore,
        `${cityLabel} (${provLabel}): ${distanceKm} km`
      );
      return;
    }

    if (roundIdx === cities.length - 1) {
      setFinished(true);
      setReviewIdx(roundIdx);
      const total = nextResults.reduce((s, r) => s + r.score, 0);
      const max = cities.length * 200;
      const rows = nextResults.map((r, i) => {
        const icon = getRoundScoreEmoji(r.score, colorblind, 200);
        const provMark = r.provinceCorrect ? '✓' : '✗';
        return `R${i + 1} ${icon} ${provMark} · ${r.distanceKm} km (${r.score})`;
      });
      onComplete?.(total, max, rows);
    }
  };

  const handleNext = () => {
    setRoundIdx((i) => i + 1);
    setSelectedProvince(null);
    setPinCoords(null);
    setHintUsed(false);
    setRevealed(false);
  };

  useGameHotkeys({
    enabled: !finished,
    onEnter: () => {
      if (canSubmit) handleConfirm();
      else if (revealed && !finished && !singleRoundMode) handleNext();
    },
    onHint: () => {
      if (!revealed && !hintUsed && !hardMode) setHintUsed(true);
    },
  });

  const displayPin: [number, number] | null =
    finished && results[displayIdx]
      ? [results[displayIdx].pinLon, results[displayIdx].pinLat]
      : pinCoords;
  const displaySelectedProvince: DutchProvinceId | null =
    finished && results[displayIdx] ? results[displayIdx].selectedProvinceId : selectedProvince;
  const lastResult = finished ? (results[displayIdx] ?? null) : revealed ? results[results.length - 1] : null;
  const totalScore = results.reduce((s, r) => s + r.score, 0);
  const maxScore = cities.length * 200;
  const provHits = results.filter((r) => r.provinceCorrect).length;
  const avgDistance =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.distanceKm, 0) / results.length)
      : 0;

  const targetPinColor = colorblind ? '#0072B2' : '#0D9488';
  const userPinColor = colorblind ? '#D55E00' : '#DC2626';

  const spoilerFreeRows = results.map((r, i) => {
    const icon = getRoundScoreEmoji(r.score, colorblind, 200);
    const provMark = r.provinceCorrect ? '✓' : '✗';
    return `R${i + 1} ${icon} ${provMark} · ${r.distanceKm} km (${r.score})`;
  });

  const summary: GameResultSummary | null =
    finished && !singleRoundMode
      ? {
          score: totalScore,
          maxScore,
          headline:
            totalScore >= 800
              ? lang === 'nl'
                ? 'Nederland-Topografie Meester!'
                : 'Dutch Provinces Master!'
              : lang === 'nl'
                ? '5 Nederlandse Steden Gelokaliseerd'
                : '5 Dutch Cities Pinpointed',
          subline:
            lang === 'nl'
              ? `${provHits}/${cities.length} provincies juist · gem. ${avgDistance} km afwijking.`
              : `${provHits}/${cities.length} provinces right · avg miss ${avgDistance} km.`,
          details: [
            {
              label: lang === 'nl' ? 'Provincies' : 'Provinces',
              value: `${provHits} / ${cities.length}`,
            },
            {
              label: lang === 'nl' ? 'Gem. afstand' : 'Avg distance',
              value: `${avgDistance} km`,
            },
          ],
          emojiPreviewRows: spoilerFreeRows,
          shareText: buildEmojiShareCard({
            gameName: `${lang === 'nl' ? 'NL Provincies & Steden' : 'Dutch Provinces & Cities'}${hardMode ? (lang === 'nl' ? ' 🔥 Moeilijk' : ' 🔥 Hard') : ''}`,
            dateLabel: modeLabel,
            score: totalScore,
            maxScore,
            rows: spoilerFreeRows,
            url: getGameShareUrl('nlprovinces'),
          }),
          didYouKnow: lang === 'nl' ? currentCity?.factNl : currentCity?.factEn,
        }
      : null;

  if (!currentCity) return null;

  const cityName = lang === 'nl' ? currentCity.nameNl : currentCity.nameEn;
  const correctProvinceName = correctProvince
    ? lang === 'nl'
      ? correctProvince.nameNl
      : correctProvince.nameEn
    : '';
  const hintText = lang === 'nl' ? currentCity.hintNl : currentCity.hintEn;
  const factText = lang === 'nl' ? currentCity.factNl : currentCity.factEn;

  const successBoxClass = colorblind
    ? 'border-[#0072B2]/40 bg-[#EFF6FF] dark:border-[#38BDF8]/40 dark:bg-[#0C2540]'
    : 'border-[#0D9488]/40 bg-[#ECFDF5] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]';
  const successTextClass = colorblind
    ? 'text-[#0072B2] dark:text-[#7DD3FC]'
    : 'text-[#047857] dark:text-[#5EEAD4]';

  const content = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Label-free Leaflet Netherlands Map */}
      <div className="overflow-hidden rounded-2xl border border-[#D4DCE6] bg-[#DBEAFE] lg:col-span-7 dark:border-[#243247] dark:bg-[#0D1E35]">
        <NlLeafletPinMap
          lang={lang}
          defaultStyle="voyager"
          allowStyleToggle
          pinCoords={displayPin}
          targetCoords={[currentCity.lon, currentCity.lat]}
          targetLabel={`${cityName} (${correctProvinceName})`}
          revealed={revealed || finished}
          resetKey={`${seed}-${displayIdx}`}
          userPinColor={userPinColor}
          targetPinColor={targetPinColor}
          onPickCoords={(coords) => {
            if (!revealed && !finished) setPinCoords(coords);
          }}
          ariaLabel={
            lang === 'nl'
              ? 'Blinde topografische kaart van Nederland voor NL Provincies en Steden'
              : 'Label-free topographic map of the Netherlands for Dutch Provinces and Cities'
          }
          testId="nlprovinces-map"
        />
      </div>

      {/* Right Column: Target City, 12-Province Picker, Reveal & Fact */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 sm:p-6 lg:col-span-5 dark:border-[#243247] dark:bg-[#111B2E]">
        <div>
          {/* Round Header */}
          <div className="flex items-center justify-between text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-[#003082] dark:text-[#93C5FD]" aria-hidden="true" />
              {t.roundOf} {displayIdx + 1} / {cities.length}
            </span>
            <span className="font-mono font-bold text-[#003082] tabular-nums dark:text-[#93C5FD]">
              {totalScore.toLocaleString('nl-NL')} / {maxScore.toLocaleString('nl-NL')}
            </span>
          </div>

          {/* Target City Card */}
          <div className="mt-3.5 rounded-xl border border-[#DCE3EC] bg-[#F7F8FA] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center justify-between gap-2 text-xs text-[#526075] dark:text-[#94A3B8]">
              <span>
                {lang === 'nl'
                  ? 'Kies de provincie én prik deze stad'
                  : 'Select the province & pinpoint this city'}
              </span>
              {revealed && currentCity.isCapital && (
                <span className="font-semibold text-[#003082] dark:text-[#FFC917]">
                  {lang === 'nl' ? 'Provinciehoofdstad' : 'Provincial Capital'}
                </span>
              )}
            </div>
            <h2
              data-testid="nlprovinces-target-city"
              className="mt-1 font-display text-2xl font-bold text-[#003082] dark:text-[#93C5FD]"
            >
              {cityName}
            </h2>
            {hintUsed && !revealed && (
              <p className="mt-2 text-xs leading-relaxed text-[#0F766E] dark:text-[#5EEAD4]">
                {hintText}
              </p>
            )}
          </div>

          {/* Optional Hint Button */}
          {!revealed && !hintUsed && !hardMode && (
            <button
              type="button"
              onClick={() => setHintUsed(true)}
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#526075] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-[#93C5FD]"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {lang === 'nl' ? 'Toon regiohint (-20 pt)' : 'Show regional hint (-20 pts)'}
              </span>
            </button>
          )}

          {/* Step 1: 12-Province Interactive Selector */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
              <span>
                {lang === 'nl' ? '1. Kies de provincie (+50 pt)' : '1. Choose Province (+50 pts)'}
              </span>
              <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                {pinCoords
                  ? lang === 'nl'
                    ? '2. Pin geplaatst ✓'
                    : '2. Pin placed ✓'
                  : lang === 'nl'
                    ? '2. Klik op kaart'
                    : '2. Click on map'}
              </span>
            </div>

            <div
              data-testid="nlprovinces-picker"
              className="grid grid-cols-2 gap-1.5"
              role="radiogroup"
              aria-label={lang === 'nl' ? 'Nederlandse provincies' : 'Dutch provinces'}
            >
              {NL_PROVINCES.map((prov) => {
                const label = lang === 'nl' ? prov.nameNl : prov.nameEn;
                const isSelected = displaySelectedProvince === prov.id;
                const isCorrectProv = currentCity.provinceId === prov.id;

                let btnStyle =
                  'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#243247] dark:bg-[#0B1220] dark:text-[#E2E8F0] dark:hover:border-[#60A5FA]';

                if (revealed) {
                  if (isCorrectProv) {
                    btnStyle = colorblind
                      ? 'border-[#0072B2] bg-[#DBEAFE] text-[#003082] font-bold dark:border-[#38BDF8] dark:bg-[#0C2540] dark:text-[#7DD3FC]'
                      : 'border-[#0D9488] bg-[#ECFDF5] text-[#065F46] font-bold dark:border-[#14B8A6] dark:bg-[#0D2A29] dark:text-[#5EEAD4]';
                  } else if (isSelected && !isCorrectProv) {
                    btnStyle = colorblind
                      ? 'border-[#D55E00] bg-[#FFF7ED] text-[#9A3412] dark:border-[#FB923C] dark:bg-[#431407] dark:text-[#FDBA74]'
                      : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] dark:border-[#F87171] dark:bg-[#450A0A] dark:text-[#FCA5A5]';
                  } else {
                    btnStyle =
                      'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-60 dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#475569]';
                  }
                } else if (isSelected) {
                  btnStyle =
                    'border-[#003082] bg-[#003082] text-white font-bold dark:border-[#FFC917] dark:bg-[#FFC917] dark:text-[#0F1B2D]';
                }

                return (
                  <button
                    key={prov.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={revealed}
                    data-testid={`province-btn-${prov.id}`}
                    onClick={() => {
                      setSelectedProvince(prov.id);
                      playTick(soundEnabled);
                    }}
                    className={`flex min-h-[38px] items-center justify-between gap-1 rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${btnStyle}`}
                  >
                    <span className="truncate">{label}</span>
                    {revealed && isCorrectProv && <Check className="h-3.5 w-3.5 shrink-0" />}
                    {revealed && isSelected && !isCorrectProv && (
                      <X className="h-3.5 w-3.5 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reveal Feedback & Dutch Geography Fact */}
          {revealed && lastResult && (
            <div className="mt-4 space-y-3">
              <div className={`rounded-xl border p-3.5 ${successBoxClass}`}>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${successTextClass}`}>
                    {lastResult.provinceCorrect
                      ? lang === 'nl'
                        ? `Provincie juist: ${lastResult.provinceName}`
                        : `Province correct: ${lastResult.provinceName}`
                      : lang === 'nl'
                        ? `Juiste provincie: ${lastResult.provinceName}`
                        : `Correct province: ${lastResult.provinceName}`}
                  </span>
                  <span className={`font-mono text-base font-bold tabular-nums ${successTextClass}`}>
                    +{lastResult.score} {lang === 'nl' ? 'pt' : 'pts'}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#334155] tabular-nums dark:text-[#CBD5E1]">
                  <span>
                    {lang === 'nl' ? 'Provincie' : 'Province'}: +{lastResult.provinceScore}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lang === 'nl' ? 'Pin' : 'Pin'}: {lastResult.distanceKm} km (+{lastResult.pinScore})
                  </span>
                  {lastResult.hintUsed && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Hint: -{singleRoundMode ? 100 : 20}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 dark:border-[#243247] dark:bg-[#0B1220]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#003082] dark:text-[#93C5FD]">
                  <Lightbulb className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Wist je dat?' : 'Did you know?'}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                  {factText}
                </p>
              </div>
            </div>
          )}

          {/* Round-by-round inspector once finished */}
          {finished && !singleRoundMode && results.length > 0 && (
            <div className="mt-4 space-y-1.5">
              <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Klik op een stad om je pin terug te kijken'
                  : 'Click a city to inspect your pin on the map'}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {results.map((r, i) => (
                  <button
                    key={`${r.cityName}-${i}`}
                    type="button"
                    onClick={() => setReviewIdx(i)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                      displayIdx === i
                        ? 'border-[#003082] bg-[#EEF3FA] dark:border-[#60A5FA] dark:bg-[#172742]'
                        : 'border-[#E2E7EE] bg-[#F7F8FA] hover:border-[#003082]/50 dark:border-[#243247] dark:bg-[#0B1220]'
                    }`}
                  >
                    <span className="truncate font-medium text-[#0F1B2D] dark:text-[#F1F5F9]">
                      {i + 1}. {r.cityName} ({r.provinceCorrect ? '✓' : '✗'})
                    </span>
                    <span className="ml-2 shrink-0 font-mono text-[#526075] tabular-nums dark:text-[#94A3B8]">
                      {r.distanceKm} km · <strong className="text-[#003082] dark:text-[#93C5FD]">{r.score}</strong>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Primary CTA */}
        <div className="mt-5">
          {!revealed ? (
            <button
              type="button"
              disabled={!canSubmit}
              data-testid="nlprovinces-confirm-btn"
              onClick={handleConfirm}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#002366] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <MapPin className="h-4 w-4 text-[#FFC917]" aria-hidden="true" />
              <span>
                {!selectedProvince && !pinCoords
                  ? lang === 'nl'
                    ? 'Kies provincie & plaats pin'
                    : 'Pick province & drop pin'
                  : !selectedProvince
                    ? lang === 'nl'
                      ? 'Kies nog een provincie'
                      : 'Select a province'
                    : !pinCoords
                      ? lang === 'nl'
                        ? 'Plaats nog je pin op de kaart'
                        : 'Drop your pin on the map'
                      : lang === 'nl'
                        ? 'Bevestig Provincie & Pin'
                        : 'Confirm Province & Pin'}
              </span>
            </button>
          ) : !finished && !singleRoundMode ? (
            <button
              type="button"
              data-testid="nlprovinces-next-btn"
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
  );

  if (singleRoundMode) {
    return content;
  }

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
