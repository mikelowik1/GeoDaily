import React, { useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flag,
  Heart,
  Lightbulb,
  MapPin,
  TrainFront,
  XCircle,
} from 'lucide-react';
import { ChallengeConfig, GameMode, RoundScore, RouteItem } from '../types';
import {
  BONUS_SCORE,
  CHALLENGE_ROUNDS,
  cleanStationName,
  DAILY_ROUNDS,
  formatDiffLabel,
  formatTime,
  getRouteHintText,
  getScoreTier,
  HINT_PENALTY,
  MAX_TIME_SCORE,
  SURVIVAL_MARGIN_MINUTES,
  SURVIVAL_MAX_LIVES,
} from '../utils/gameLogic';
import { RouteMap } from './RouteMap';
import { TimeInput } from './TimeInput';
import { TransferAutocomplete } from './TransferAutocomplete';
import { TripTimeline } from './TripTimeline';

interface GameViewProps {
  mode: GameMode;
  dayNumber: number;
  roundIndex: number;
  route: RouteItem;
  allRoutes: RouteItem[];
  allStations: string[];
  scores: RoundScore[];
  guessMinutes: number;
  phase: 'guess' | 'bonus' | 'summary';
  hintUsed: boolean;
  livesRemaining: number;
  challengeConfig: ChallengeConfig | null;
  transferInput: string;
  transferFeedback: 'correct' | 'wrong' | 'skipped' | null;
  blindMode: boolean;
  darkMode: boolean;
  onGuessChange: (m: number) => void;
  onUseHint: () => void;
  onSubmitTime: () => void;
  onTransferInputChange: (val: string) => void;
  onSubmitBonus: () => void;
  onSkipBonus: () => void;
  onNextRound: () => void;
  onFinishPractice: () => void;
  onNudgeSound: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  mode,
  dayNumber,
  roundIndex,
  route,
  allRoutes,
  allStations,
  scores,
  guessMinutes,
  phase,
  hintUsed,
  livesRemaining,
  challengeConfig,
  transferInput,
  transferFeedback,
  blindMode,
  darkMode,
  onGuessChange,
  onUseHint,
  onSubmitTime,
  onTransferInputChange,
  onSubmitBonus,
  onSkipBonus,
  onNextRound,
  onFinishPractice,
  onNudgeSound,
}) => {
  const currentScoreObj = scores[roundIndex];
  const runningTotal = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
  const startName = cleanStationName(route.vertrek);
  const endName = cleanStationName(route.aankomst);
  const hasTransfer = route.overstappen && route.overstappen.length > 0;
  const totalFixedRounds =
    mode === 'daily' ? DAILY_ROUNDS : mode === 'challenge' ? CHALLENGE_ROUNDS : null;
  const isFinalFixedRound = totalFixedRounds !== null && roundIndex === totalFixedRounds - 1;
  const isSurvivalGameOver = mode === 'survival' && livesRemaining <= 0;
  const mapRevealed = phase === 'summary' || (phase === 'bonus' && !hasTransfer);

  // Enter shortcut to advance when in summary phase
  useEffect(() => {
    if (phase !== 'summary') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onNextRound();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, onNextRound]);

  const tier = currentScoreObj ? getScoreTier(currentScoreObj.timeScore) : null;
  const hintText = getRouteHintText(route);

  // Comparison bar positions for Phase 2
  const maxBarScale = Math.max(route.reistijd, guessMinutes, 60) * 1.15;
  const guessPct = Math.min(98, Math.max(2, (guessMinutes / maxBarScale) * 100));
  const realPct = Math.min(98, Math.max(2, (route.reistijd / maxBarScale) * 100));

  const modeLabel =
    mode === 'daily'
      ? `Dagelijkse Uitdaging #${dayNumber}`
      : mode === 'survival'
        ? 'Survival (Blijf op het spoor)'
        : mode === 'challenge'
          ? `Vriendenuitdaging #${challengeConfig?.seed ?? ''}`
          : 'Oefenmodus';

  return (
    <div className="space-y-5">
      {/* Departure Board Route Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-[#003082] text-white dark:border-[#243454] dark:bg-[#132242]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 px-5 py-3 text-xs text-white/80 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span>{modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-[#FFC917]">
              {totalFixedRounds !== null
                ? `Ronde ${roundIndex + 1} / ${totalFixedRounds}`
                : `Ronde ${roundIndex + 1}`}
            </span>
            {mode === 'challenge' && challengeConfig?.targetScore !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-white">
                  Doel: {challengeConfig.targetScore.toLocaleString('nl-NL')} pt
                </span>
              </>
            )}
            {blindMode && (
              <>
                <span aria-hidden="true">·</span>
                <span>Moeilijke modus</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            {mode === 'survival' && (
              <div
                className="flex items-center gap-1"
                aria-label={`${livesRemaining} van ${SURVIVAL_MAX_LIVES} levens over`}
                title={`Binnen ±${SURVIVAL_MARGIN_MINUTES} min blijven om levens te behouden`}
              >
                {Array.from({ length: SURVIVAL_MAX_LIVES }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 transition-all ${
                      i < livesRemaining
                        ? 'fill-[#F87171] text-[#F87171]'
                        : 'fill-transparent text-white/30'
                    }`}
                  />
                ))}
              </div>
            )}

            <span className="font-mono-tabular font-semibold text-white">
              Score: {runningTotal.toLocaleString('nl-NL')} pt
            </span>

            {mode === 'practice' && scores.length > 0 && (
              <button
                type="button"
                onClick={onFinishPractice}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/25"
              >
                <Flag className="h-3 w-3" />
                <span>Stop &amp; overzicht</span>
              </button>
            )}
          </div>
        </div>

        {/* Station Route Title */}
        <div className="flex flex-col gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#FFC917] sm:text-3xl">
              {startName}
            </span>
            <ArrowRight className="h-6 w-6 shrink-0 text-white/75" aria-hidden="true" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {endName}
            </span>
          </div>

          {totalFixedRounds !== null && (
            <div className="flex items-center gap-1.5" aria-label="Voortgang rondes">
              {Array.from({ length: totalFixedRounds }).map((_, i) => {
                const done = i < scores.length && (i < roundIndex || phase !== 'guess');
                const active = i === roundIndex;
                return (
                  <span
                    key={i}
                    className={`h-2 rounded-full transition-all ${
                      active
                        ? 'w-7 bg-[#FFC917]'
                        : done
                          ? 'w-3.5 bg-white'
                          : 'w-3.5 bg-white/25'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main 2-column Play Arena */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left: Interactive Map Stage */}
        <div className="flex flex-col rounded-2xl border border-[#DDE4EE] bg-white p-4 lg:col-span-7 dark:border-[#243454] dark:bg-[#152038]">
          <div className="mb-3 flex items-center justify-between px-1 text-xs text-[#64748B] dark:text-[#8CA1C4]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 text-[#003082] dark:text-[#FFC917]" />
              {mapRevealed
                ? hasTransfer
                  ? 'Werkelijke route inclusief overstapstation(s)'
                  : 'Rechtstreekse verbinding op de kaart'
                : 'Hemelsbrede ligging van vertrek- en aankomststation'}
            </span>
          </div>
          <RouteMap
            route={route}
            allRoutes={allRoutes}
            revealed={mapRevealed}
            blindMode={blindMode}
            darkMode={darkMode}
            className="min-h-[300px] flex-1 lg:min-h-[430px]"
          />
        </div>

        {/* Right: Active Control & Result Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DDE4EE] bg-white p-6 lg:col-span-5 dark:border-[#243454] dark:bg-[#152038]">
          {phase === 'guess' ? (
            <div className="flex h-full flex-col justify-between">
              <TimeInput
                value={guessMinutes}
                min={1}
                max={360}
                onChange={onGuessChange}
                onSubmit={onSubmitTime}
                onNudgeSound={onNudgeSound}
              />

              {/* Optional Hint Section (-100 pt) */}
              <div className="mt-5 border-t border-[#EFF3F8] pt-4 dark:border-[#243454]">
                {hintUsed ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D877] bg-[#FFFBEB] px-3.5 py-3 text-xs dark:border-[#6B5414] dark:bg-[#241E0D]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#FFC917]" />
                    <div>
                      <p className="font-bold text-[#92400E] dark:text-[#FFC917]">
                        Hint (-{HINT_PENALTY} pt)
                      </p>
                      <p className="mt-0.5 font-medium text-[#425470] dark:text-[#E2E8F0]">
                        {hintText}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
                      {mode === 'survival'
                        ? `Blijf binnen ±${SURVIVAL_MARGIN_MINUTES} min om geen leven te verliezen.`
                        : 'Twijfel je over het traject?'}
                    </p>
                    <button
                      type="button"
                      onClick={onUseHint}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#2E4268] dark:bg-[#101A2F] dark:text-[#FFC917] dark:hover:border-[#FFC917]"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Hint (-{HINT_PENALTY} pt)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div>
                {/* Time Result Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B] dark:text-[#8CA1C4]">
                      Tijd-score{currentScoreObj?.hintUsed ? ` (incl. -${HINT_PENALTY} hint)` : ''}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-3xl font-bold text-[#003082] dark:text-white">
                      {currentScoreObj?.timeScore ?? 0}{' '}
                      <span className="text-base font-medium text-[#64748B] dark:text-[#8CA1C4]">
                        / {MAX_TIME_SCORE}
                      </span>
                    </p>
                  </div>

                  {tier && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                        tier.tone === 'emerald'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : tier.tone === 'amber'
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                      }`}
                    >
                      {tier.tone === 'emerald' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : tier.tone === 'amber' ? (
                        <TrainFront className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      <span>
                        {Math.abs(guessMinutes - route.reistijd) <= 5 ? 'Perfect!' : tier.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Survival Life Status */}
                {mode === 'survival' && currentScoreObj && (
                  <div
                    className={`mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                      currentScoreObj.lifeLost
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#14532D] dark:bg-[#0F241A] dark:text-[#86EFAC]'
                    }`}
                  >
                    <span>
                      {currentScoreObj.lifeLost
                        ? livesRemaining <= 0
                          ? `Meer dan ${SURVIVAL_MARGIN_MINUTES} min ernaast — laatste leven verloren!`
                          : `Meer dan ${SURVIVAL_MARGIN_MINUTES} min ernaast — 1 leven verloren`
                        : `Binnen ±${SURVIVAL_MARGIN_MINUTES} min — leven behouden`}
                    </span>
                    <span className="font-mono-tabular">
                      {livesRemaining}/{SURVIVAL_MAX_LIVES}
                    </span>
                  </div>
                )}

                {/* Guess vs Actual Comparison */}
                <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243454] dark:bg-[#0D1526]">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">Jouw schatting</p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#1E293B] dark:text-[#E2E8F0]">
                        {formatTime(guessMinutes)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">Echte NS-tijd</p>
                      <p className="font-mono-tabular mt-0.5 text-xl font-bold text-[#003082] dark:text-[#FFC917]">
                        {formatTime(route.reistijd)}
                      </p>
                    </div>
                  </div>

                  {/* Visual Scale Bar */}
                  <div className="relative mt-4 h-2.5 w-full rounded-full bg-[#DCE4F0] dark:bg-[#1E2D4C]">
                    <div
                      className="absolute top-0 h-full rounded-full bg-[#003082]/25 dark:bg-[#FFC917]/25"
                      style={{
                        left: `${Math.min(guessPct, realPct)}%`,
                        width: `${Math.max(2, Math.abs(realPct - guessPct))}%`,
                      }}
                    />
                    <div
                      title={`Jouw schatting: ${formatTime(guessMinutes)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#475569] shadow-xs dark:border-[#0D1526] dark:bg-[#CBD5E1]"
                      style={{ left: `${guessPct}%` }}
                    />
                    <div
                      title={`Echte reistijd: ${formatTime(route.reistijd)}`}
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#003082] bg-[#FFC917] shadow-xs"
                      style={{ left: `${realPct}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs font-medium text-[#425470] dark:text-[#A9BCD9]">
                    {formatDiffLabel(guessMinutes, route.reistijd)}
                  </p>
                </div>

                {/* Phase 2A: Transfer Bonus Question */}
                {phase === 'bonus' && hasTransfer && (
                  <TransferAutocomplete
                    stations={allStations}
                    excludeStations={[startName, endName]}
                    value={transferInput}
                    onChange={onTransferInputChange}
                    onSubmit={onSubmitBonus}
                    onSkip={onSkipBonus}
                    transferCount={route.overstappen.length}
                  />
                )}

                {/* Phase 2B: Summary & Timeline */}
                {phase === 'summary' && (
                  <div>
                    {hasTransfer ? (
                      <div className="mt-4 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] px-4 py-3 text-sm dark:border-[#243454] dark:bg-[#0D1526]">
                        {transferFeedback === 'correct' ? (
                          <p className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                            Overstap goed geraden — +{BONUS_SCORE} bonuspunten!
                          </p>
                        ) : transferFeedback === 'wrong' ? (
                          <div>
                            <p className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
                              Niet het juiste overstapstation.
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A] dark:text-[#A5B8D8]">
                              Overstap in:{' '}
                              <strong className="text-[#0F1B33] dark:text-white">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-semibold text-[#4B5D7A] dark:text-[#A5B8D8]">
                              Overstap-bonus overgeslagen.
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5D7A] dark:text-[#A5B8D8]">
                              Overstap in:{' '}
                              <strong className="text-[#0F1B33] dark:text-white">
                                {route.overstappen.map(cleanStationName).join(', ')}
                              </strong>
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">
                        Rechtstreekse verbinding — geen overstap nodig.
                      </p>
                    )}

                    <TripTimeline route={route} />
                  </div>
                )}
              </div>

              {phase === 'summary' && (
                <button
                  type="button"
                  onClick={onNextRound}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-6 py-3.5 text-base font-bold text-white transition-all hover:bg-[#002363] active:scale-[0.99] dark:bg-[#FFC917] dark:text-[#003082] dark:hover:bg-[#eab60e]"
                >
                  <span>
                    {isSurvivalGameOver
                      ? 'Bekijk eindscore (Game over)'
                      : isFinalFixedRound
                        ? 'Bekijk eindscore'
                        : 'Volgende traject'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
