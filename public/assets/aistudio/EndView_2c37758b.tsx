import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  Home,
  Link2,
  RotateCcw,
  Share2,
  Trophy,
} from 'lucide-react';
import { ChallengeConfig, GameMode, RoundScore, RouteItem, SurvivalBest } from '../types';
import {
  buildChallengeUrl,
  buildShareText,
  cleanStationName,
  formatDutchDateForDay,
  formatTime,
  getMaxScoreForDay,
  getMaxScoreForRoutes,
  getPerformanceRank,
  getScoreTier,
  getTimeUntilNextDaily,
} from '../utils/gameLogic';
import { RouteMap } from './RouteMap';
import { TripTimeline } from './TripTimeline';

interface EndViewProps {
  mode: GameMode;
  dayNumber: number;
  todayDayNumber: number;
  scores: RoundScore[];
  routesPlayed: RouteItem[];
  allRoutes: RouteItem[];
  challengeConfig: ChallengeConfig | null;
  survivalBest: SurvivalBest;
  isNewSurvivalRecord: boolean;
  darkMode: boolean;
  onShareCopy: (text: string, customMsg?: string) => void;
  onGoHome: () => void;
  onOpenArchive: () => void;
  onPlayPracticeAgain: () => void;
  onPlaySurvivalAgain: () => void;
  onStartNewChallenge: () => void;
}

export const EndView: React.FC<EndViewProps> = ({
  mode,
  dayNumber,
  todayDayNumber,
  scores,
  routesPlayed,
  allRoutes,
  challengeConfig,
  survivalBest,
  isNewSurvivalRecord,
  darkMode,
  onShareCopy,
  onGoHome,
  onOpenArchive,
  onPlayPracticeAgain,
  onPlaySurvivalAgain,
  onStartNewChallenge,
}) => {
  const [countdown, setCountdown] = useState(getTimeUntilNextDaily());
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(getTimeUntilNextDaily());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const totalScore = scores.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0);
  const maxTotalScore =
    mode === 'daily'
      ? getMaxScoreForDay(dayNumber, allRoutes)
      : getMaxScoreForRoutes(routesPlayed) || scores.length * 1000;

  const pct = maxTotalScore > 0 ? Math.min(100, Math.round((totalScore / maxTotalScore) * 100)) : 0;
  const rank = getPerformanceRank(pct);

  const shareMode: 'daily' | 'challenge' | 'survival' | null =
    mode === 'daily'
      ? 'daily'
      : mode === 'challenge'
        ? 'challenge'
        : mode === 'survival'
          ? 'survival'
          : null;

  const shareText = shareMode
    ? buildShareText(shareMode, dayNumber, scores, maxTotalScore, challengeConfig?.seed)
    : '';

  const challengeLink =
    mode === 'challenge' && challengeConfig
      ? buildChallengeUrl(challengeConfig.seed, totalScore)
      : null;

  const handleCopy = () => {
    if (!shareText) return;
    onShareCopy(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyChallengeLink = () => {
    if (!challengeLink) return;
    onShareCopy(challengeLink, 'Uitdagingslink gekopieerd — stuur hem naar een vriend!');
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  const targetDiff =
    mode === 'challenge' && challengeConfig?.targetScore !== undefined
      ? totalScore - challengeConfig.targetScore
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Main Score Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-white dark:border-[#243454] dark:bg-[#152038]">
        <div className="bg-[#003082] px-6 py-7 text-white sm:px-8 dark:bg-[#132242]">
          <p className="text-xs font-medium text-white/75">
            {mode === 'daily'
              ? `Dagelijkse Uitdaging #${dayNumber} · ${formatDutchDateForDay(dayNumber, true)}`
              : mode === 'survival'
                ? `Survival (Blijf op het spoor) · ${scores.length} ${scores.length === 1 ? 'rit' : 'ritten'} overleefd`
                : mode === 'challenge'
                  ? `Vriendenuitdaging #${challengeConfig?.seed ?? ''} · ${scores.length} trajecten`
                  : `Oefensessie · ${scores.length} ${scores.length === 1 ? 'traject' : 'trajecten'}`}
          </p>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FFC917] sm:text-4xl">
                {mode === 'survival' && isNewSurvivalRecord
                  ? 'Nieuw Survival-record!'
                  : rank.title}
              </h1>
              <p className="mt-1 text-sm text-white/85">
                {mode === 'survival'
                  ? `Je bleef ${scores.length} ${scores.length === 1 ? 'rit' : 'ritten'} op het spoor (record: ${survivalBest.bestRounds} ritten · ${survivalBest.bestScore.toLocaleString('nl-NL')} pt).`
                  : rank.subtitle}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="font-mono-tabular text-4xl font-bold tracking-tight text-white">
                {totalScore.toLocaleString('nl-NL')}
                {mode !== 'survival' && (
                  <span className="text-lg font-medium text-white/65">
                    {' '}
                    / {maxTotalScore.toLocaleString('nl-NL')}
                  </span>
                )}
              </p>
              <p className="font-mono-tabular text-xs font-semibold text-[#FFC917]">
                {mode === 'survival'
                  ? `${scores.length} ${scores.length === 1 ? 'traject' : 'trajecten'} gespeeld`
                  : `${pct}% van maximaal haalbare score`}
              </p>
            </div>
          </div>

          {mode !== 'survival' && (
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#FFC917] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>

        {/* Friend Challenge Score Comparison */}
        {targetDiff !== null && challengeConfig?.targetScore !== undefined && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECF4] px-6 py-4 text-sm sm:px-8 dark:border-[#243454] ${
              targetDiff > 0
                ? 'bg-[#F0FDF4] text-[#15803D] dark:bg-[#0F241A] dark:text-[#86EFAC]'
                : targetDiff === 0
                  ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#241E0D] dark:text-[#FCD34D]'
                  : 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <Trophy className="h-4 w-4 shrink-0" />
              <span>
                {targetDiff > 0
                  ? `Gewonnen! Je versloeg je vriend met +${targetDiff.toLocaleString('nl-NL')} punten.`
                  : targetDiff === 0
                    ? 'Exact gelijkspel met je vriend!'
                    : `Net niet gehaald — je kwam ${Math.abs(targetDiff).toLocaleString('nl-NL')} punten tekort.`}
              </span>
            </div>
            <span className="font-mono-tabular text-xs font-semibold">
              Score vriend: {challengeConfig.targetScore.toLocaleString('nl-NL')} pt
            </span>
          </div>
        )}

        {/* Round-by-round Breakdown Table with Click-to-Inspect Route & Map */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#003082] dark:text-white">
              Overzicht per traject
            </h2>
            <span className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
              Klik op een rit voor kaart &amp; reisadvies
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6ECF4] text-xs font-semibold text-[#64748B] dark:border-[#243454] dark:text-[#8CA1C4]">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Traject</th>
                  <th className="py-2.5 pr-3">Schatting / Echt</th>
                  <th className="py-2.5 pr-3">Overstap</th>
                  <th className="py-2.5 text-right">Score</th>
                  <th className="w-7 py-2.5" aria-label="Details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F8] dark:divide-[#20304F]">
                {scores.map((s, idx) => {
                  const route = routesPlayed[idx];
                  const tier = getScoreTier(s.timeScore);
                  const roundTotal = s.timeScore + s.bonusScore;
                  const from =
                    s.vertrek || (route ? cleanStationName(route.vertrek) : `Ronde ${idx + 1}`);
                  const to = s.aankomst || (route ? cleanStationName(route.aankomst) : '');
                  const realT = s.realTime ?? route?.reistijd;
                  const hasTransfer =
                    s.hadTransfer ?? (route?.overstappen && route.overstappen.length > 0);
                  const isExpanded = expandedRow === idx;
                  const canExpand = Boolean(route);

                  return (
                    <React.Fragment key={idx}>
                      <tr
                        onClick={() => canExpand && setExpandedRow(isExpanded ? null : idx)}
                        className={
                          canExpand
                            ? 'cursor-pointer transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#1B2947]'
                            : undefined
                        }
                      >
                        <td className="font-mono-tabular py-3.5 pr-3 text-xs font-semibold text-[#64748B] dark:text-[#8CA1C4]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 pr-3 font-semibold text-[#0F1B33] dark:text-white">
                          <span>{to ? `${from} ➔ ${to}` : from}</span>
                          {s.hintUsed && (
                            <span className="ml-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                              (hint)
                            </span>
                          )}
                        </td>
                        <td className="font-mono-tabular py-3.5 pr-3 text-xs text-[#425470] dark:text-[#A9BCD9]">
                          {s.guess !== undefined && realT !== undefined
                            ? `${formatTime(s.guess)} / ${formatTime(realT)}`
                            : realT !== undefined
                              ? formatTime(realT)
                              : tier.label}
                        </td>
                        <td className="py-3.5 pr-3 text-xs">
                          {s.bonusScore > 0 ? (
                            <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                              +250 pt
                            </span>
                          ) : hasTransfer ? (
                            <span className="text-[#64748B] dark:text-[#8CA1C4]">Gemist</span>
                          ) : (
                            <span className="text-[#94A3B8] dark:text-[#64748B]">Rechtstreeks</span>
                          )}
                        </td>
                        <td className="font-mono-tabular py-3.5 text-right font-bold whitespace-nowrap text-[#003082] dark:text-white">
                          <span className="mr-1.5" aria-hidden="true">
                            {tier.emoji}
                          </span>
                          {roundTotal} pt
                        </td>
                        <td className="py-3.5 pl-2 text-right text-[#64748B] dark:text-[#8CA1C4]">
                          {canExpand &&
                            (isExpanded ? (
                              <ChevronUp className="inline h-4 w-4" />
                            ) : (
                              <ChevronDown className="inline h-4 w-4" />
                            ))}
                        </td>
                      </tr>

                      {isExpanded && route && (
                        <tr>
                          <td colSpan={6} className="bg-[#F8FAFC] p-4 dark:bg-[#0D1526]">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                              <div className="md:col-span-7">
                                <RouteMap
                                  route={route}
                                  allRoutes={allRoutes}
                                  revealed={true}
                                  darkMode={darkMode}
                                  className="h-[230px]"
                                />
                              </div>
                              <div className="md:col-span-5">
                                <div className="-mt-4">
                                  <TripTimeline route={route} />
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Share & Actions */}
          <div className="mt-7 flex flex-col gap-3 border-t border-[#E6ECF4] pt-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#243454]">
            {mode === 'daily' && dayNumber === todayDayNumber ? (
              <div className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
                Volgende Spoor-dle over{' '}
                <span className="font-mono-tabular font-bold text-[#003082] dark:text-[#FFC917]">
                  {countdown}
                </span>
              </div>
            ) : (
              <div />
            )}

            <div className="flex flex-wrap gap-2.5">
              {challengeLink && (
                <button
                  type="button"
                  onClick={handleCopyChallengeLink}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-5 py-3 text-sm font-bold text-[#003082] transition-colors hover:bg-[#eab60e]"
                >
                  {linkCopied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                  <span>{linkCopied ? 'Link gekopieerd!' : 'Kopieer uitdagingslink'}</span>
                </button>
              )}

              {(mode === 'daily' || mode === 'survival') && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-5 py-3 text-sm font-bold text-[#003082] transition-colors hover:bg-[#eab60e]"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  <span>{copied ? 'Gekopieerd!' : 'Deel resultaat'}</span>
                </button>
              )}

              {mode === 'survival' && (
                <button
                  type="button"
                  onClick={onPlaySurvivalAgain}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC] dark:border-[#2E4268] dark:bg-transparent dark:text-white dark:hover:bg-[#1C2B4B]"
                >
                  <Flame className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" />
                  <span>Opnieuw Survival</span>
                </button>
              )}

              {mode === 'challenge' && (
                <button
                  type="button"
                  onClick={onStartNewChallenge}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC] dark:border-[#2E4268] dark:bg-transparent dark:text-white dark:hover:bg-[#1C2B4B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Nieuwe uitdaging</span>
                </button>
              )}

              {mode === 'practice' && (
                <button
                  type="button"
                  onClick={onPlayPracticeAgain}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-5 py-3 text-sm font-bold text-[#003082] transition-colors hover:bg-[#eab60e]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Opnieuw oefenen</span>
                </button>
              )}

              {mode !== 'survival' && (
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#F8FAFC] dark:border-[#2E4268] dark:bg-transparent dark:text-white dark:hover:bg-[#1C2B4B]"
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Archief</span>
                </button>
              )}

              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#002363] dark:bg-[#233863] dark:hover:bg-[#2C457A]"
              >
                <Home className="h-4 w-4" />
                <span>Hoofdmenu</span>
              </button>
            </div>
          </div>

          {/* Share Preview */}
          {shareText && (
            <div className="mt-5 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243454] dark:bg-[#0D1526]">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#64748B] dark:text-[#8CA1C4]">
                  Voorbeeld deelbericht
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#003082] hover:underline dark:text-[#FFC917]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Kopieer tekst</span>
                </button>
              </div>
              <pre className="font-mono-tabular whitespace-pre-wrap break-all text-xs leading-relaxed text-[#334666] dark:text-[#B8CAE4]">
                {shareText}
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
