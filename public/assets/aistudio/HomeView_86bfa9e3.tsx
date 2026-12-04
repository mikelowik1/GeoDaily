import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Compass,
  EyeOff,
  Flame,
  Infinity as InfinityIcon,
  Share2,
  Trophy,
} from 'lucide-react';
import {
  PracticeDifficulty,
  PracticeFilter,
  RouteItem,
  StatsSummary,
  SurvivalBest,
} from '../types';
import {
  DAILY_ROUNDS,
  filterPracticeRoutes,
  formatDutchDateForDay,
  generateDailyRoutes,
  getAllStations,
  getTimeUntilNextDaily,
  SURVIVAL_MARGIN_MINUTES,
  SURVIVAL_MAX_LIVES,
} from '../utils/gameLogic';

interface HomeViewProps {
  todayDayNumber: number;
  todayPlayed: boolean;
  hasDailyInProgress: boolean;
  dailyProgressRound: number | null;
  todayScore: number | null;
  todayMaxScore: number;
  allRoutes: RouteItem[];
  stats: StatsSummary;
  survivalBest: SurvivalBest;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  practiceFilter: PracticeFilter;
  practiceDifficulty: PracticeDifficulty;
  blindMode: boolean;
  onPracticeFilterChange: (f: PracticeFilter) => void;
  onPracticeDifficultyChange: (d: PracticeDifficulty) => void;
  onBlindModeChange: (v: boolean) => void;
  onStartDaily: () => void;
  onStartSurvival: () => void;
  onStartChallenge: () => void;
  onStartPractice: () => void;
  onOpenArchive: () => void;
  onOpenStats: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  todayDayNumber,
  todayPlayed,
  hasDailyInProgress,
  dailyProgressRound,
  todayScore,
  todayMaxScore,
  allRoutes,
  stats,
  survivalBest,
  unlockedAchievementsCount,
  totalAchievementsCount,
  practiceFilter,
  practiceDifficulty,
  blindMode,
  onPracticeFilterChange,
  onPracticeDifficultyChange,
  onBlindModeChange,
  onStartDaily,
  onStartSurvival,
  onStartChallenge,
  onStartPractice,
  onOpenArchive,
  onOpenStats,
}) => {
  const [countdown, setCountdown] = useState<string>(() => getTimeUntilNextDaily());

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(getTimeUntilNextDaily());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const todaySummary = useMemo(() => {
    const routes = generateDailyRoutes(todayDayNumber, allRoutes);
    const transferCount = routes.filter((r) => r.overstappen && r.overstappen.length > 0).length;
    const directCount = routes.length - transferCount;
    return {
      total: routes.length || DAILY_ROUNDS,
      directCount,
      transferCount,
    };
  }, [todayDayNumber, allRoutes]);

  const stationCount = useMemo(() => getAllStations(allRoutes).length, [allRoutes]);

  const matchingPracticeCount = useMemo(
    () => filterPracticeRoutes(allRoutes, practiceFilter, practiceDifficulty).length,
    [allRoutes, practiceFilter, practiceDifficulty]
  );

  const filterOptions: { id: PracticeFilter; label: string }[] = [
    { id: 'all', label: 'Alle ritten' },
    { id: 'direct', label: 'Rechtstreeks' },
    { id: 'transfer', label: 'Met overstap' },
  ];

  const difficultyOptions: { id: PracticeDifficulty; label: string }[] = [
    { id: 'all', label: 'Heel NL' },
    { id: 'major', label: 'Grote stations' },
    { id: 'short', label: 'Kort ≤45m' },
    { id: 'long', label: 'Lang ≥90m' },
  ];

  return (
    <div className="space-y-8">
      {/* Main 2-column split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Primary Departure Board & Game Modes */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DDE4EE] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-[#243454] dark:bg-[#152038]">
          <div>
            <p className="text-xs font-semibold text-[#4B5D7A] dark:text-[#9BB0D1]">
              Dag #{todayDayNumber} <span aria-hidden="true">·</span>{' '}
              {formatDutchDateForDay(todayDayNumber, true)} <span aria-hidden="true">·</span>{' '}
              {allRoutes.length.toLocaleString('nl-NL')} Nederlandse trajecten
            </p>

            <h1 className="font-display mt-3 max-w-xl text-3xl leading-[1.12] font-extrabold tracking-tight text-[#003082] [text-wrap:balance] sm:text-4xl dark:text-white">
              Hoe goed ken jij het Nederlandse spoor?
            </h1>

            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#425470] dark:text-[#A9BCD9]">
              Schat de NS-reistijd tussen vijf Nederlandse stations, verdien tot 1.000 punten per
              traject en pak 250 bonuspunten door het juiste overstapstation te raden.
            </p>

            {/* Primary Daily CTA */}
            <div className="mt-7 border-t border-[#E6ECF4] pt-6 dark:border-[#243454]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#003082] dark:text-white">
                    Dagelijkse Uitdaging #{todayDayNumber}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4B5D7A] dark:text-[#9BB0D1]">
                    {todayPlayed && todayScore !== null
                      ? `Voltooid vandaag — ${todayScore.toLocaleString('nl-NL')} / ${todayMaxScore.toLocaleString('nl-NL')} punten`
                      : hasDailyInProgress && dailyProgressRound !== null
                        ? `Bezig — verdergaan bij ronde ${dailyProgressRound + 1} van ${DAILY_ROUNDS}`
                        : '5 vaste trajecten · Voortgang wordt automatisch opgeslagen'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onStartDaily}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-6 py-3.5 text-sm font-bold text-[#003082] whitespace-nowrap transition-all hover:bg-[#eab60e] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082]"
                >
                  <span>
                    {todayPlayed
                      ? 'Bekijk resultaat'
                      : hasDailyInProgress
                        ? 'Hervat uitdaging'
                        : 'Speel vandaag'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Survival & Friend Challenge Row */}
            <div className="mt-6 grid grid-cols-1 gap-3.5 border-t border-[#E6ECF4] pt-6 sm:grid-cols-2 dark:border-[#243454]">
              <div className="flex flex-col justify-between rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243454] dark:bg-[#101A2F]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display inline-flex items-center gap-1.5 text-sm font-bold text-[#003082] dark:text-white">
                      <Flame className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" />
                      <span>Blijf op het spoor</span>
                    </h2>
                    {survivalBest.bestRounds > 0 && (
                      <span className="font-mono-tabular text-[11px] font-semibold text-[#4B5D7A] dark:text-[#9BB0D1]">
                        Record: {survivalBest.bestRounds} ritten
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D7A] dark:text-[#9BB0D1]">
                    Survival met {SURVIVAL_MAX_LIVES} levens. Zit je er meer dan{' '}
                    {SURVIVAL_MARGIN_MINUTES} min naast, dan verlies je een leven.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartSurvival}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#003082] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#233863] dark:hover:bg-[#2C457A]"
                >
                  <span>Start Survival</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243454] dark:bg-[#101A2F]">
                <div>
                  <h2 className="font-display inline-flex items-center gap-1.5 text-sm font-bold text-[#003082] dark:text-white">
                    <Share2 className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" />
                    <span>Daag een vriend uit</span>
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D7A] dark:text-[#9BB0D1]">
                    Speel 5 vaste willekeurige ritten en deel de link zodat een vriend jouw score
                    kan verslaan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartChallenge}
                  className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#2E4268] dark:bg-[#152038] dark:text-[#FFC917] dark:hover:border-[#FFC917]"
                >
                  <span>Maak vriendenuitdaging</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Practice Configurator */}
            <div className="mt-6 border-t border-[#E6ECF4] pt-6 dark:border-[#243454]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <InfinityIcon className="h-4 w-4 text-[#003082] dark:text-[#FFC917]" />
                  <h2 className="font-display text-base font-bold text-[#003082] dark:text-white">
                    Oefenmodus
                  </h2>
                </div>
                <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#8CA1C4]">
                  {matchingPracticeCount.toLocaleString('nl-NL')} ritten beschikbaar
                </span>
              </div>

              {/* Filter Row 1: Transfer type */}
              <div className="mt-3 flex flex-wrap gap-2">
                <div
                  role="group"
                  aria-label="Filter overstappen"
                  className="inline-flex rounded-lg bg-[#EFF3F8] p-1 dark:bg-[#0D1526]"
                >
                  {filterOptions.map((opt) => {
                    const active = practiceFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onPracticeFilterChange(opt.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-white text-[#003082] shadow-xs dark:bg-[#1E2E52] dark:text-[#FFC917]'
                            : 'text-[#526582] hover:text-[#003082] dark:text-[#8CA1C4] dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Filter Row 2: Region / Difficulty / Length */}
                <div
                  role="group"
                  aria-label="Filter moeilijkheid en ritduur"
                  className="inline-flex flex-wrap rounded-lg bg-[#EFF3F8] p-1 dark:bg-[#0D1526]"
                >
                  {difficultyOptions.map((opt) => {
                    const active = practiceDifficulty === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onPracticeDifficultyChange(opt.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-white text-[#003082] shadow-xs dark:bg-[#1E2E52] dark:text-[#FFC917]'
                            : 'text-[#526582] hover:text-[#003082] dark:text-[#8CA1C4] dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#334666] select-none dark:text-[#C4D3EA]">
                  <input
                    type="checkbox"
                    checked={blindMode}
                    onChange={(e) => onBlindModeChange(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#003082] dark:accent-[#FFC917]"
                  />
                  <EyeOff className="h-4 w-4 text-[#64748B] dark:text-[#8CA1C4]" />
                  <span>Moeilijke modus (kaart verborgen)</span>
                </label>

                <button
                  type="button"
                  onClick={onStartPractice}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#003082] px-5 py-3 text-sm font-bold text-white whitespace-nowrap transition-colors hover:bg-[#002363] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] dark:bg-[#233863] dark:hover:bg-[#2C457A]"
                >
                  <Compass className="h-4 w-4" />
                  <span>Start oefenrit</span>
                </button>
              </div>
            </div>
          </div>

          {/* Secondary Quick Links */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E6ECF4] pt-5 text-sm dark:border-[#243454]">
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex items-center gap-2 font-semibold text-[#003082] hover:underline dark:text-[#FFC917]"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Archief ({todayDayNumber} dagen)</span>
            </button>
            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex items-center gap-2 font-semibold text-[#4B5D7A] hover:text-[#003082] hover:underline dark:text-[#9BB0D1] dark:hover:text-white"
            >
              <Trophy className="h-4 w-4" />
              <span>
                Statistieken &amp; medailles ({unlockedAchievementsCount}/{totalAchievementsCount})
              </span>
            </button>
          </div>
        </div>

        {/* Right: Today's Board Overview + Scoring Rules */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          {/* Today's Non-Spoiler Departure Info */}
          <div className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-white dark:border-[#243454] dark:bg-[#152038]">
            <div className="flex items-center justify-between bg-[#003082] px-5 py-3.5 text-white dark:bg-[#132242]">
              <h2 className="font-display text-sm font-bold tracking-tight">
                Vandaag op het bord
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-[#FFC917]">
                #{todayDayNumber}
              </span>
            </div>

            <dl className="divide-y divide-[#EFF3F8] px-5 py-1 text-sm dark:divide-[#20304F]">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-[#4B5D7A] dark:text-[#9BB0D1]">Samenstelling reeks</dt>
                <dd className="font-semibold text-[#0F1B33] dark:text-white">
                  {todaySummary.directCount} rechtstreeks · {todaySummary.transferCount} met
                  overstap
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-[#4B5D7A] dark:text-[#9BB0D1]">Maximaal haalbaar</dt>
                <dd className="font-mono-tabular font-bold text-[#003082] dark:text-[#FFC917]">
                  {todayMaxScore.toLocaleString('nl-NL')} pt
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-[#4B5D7A] dark:text-[#9BB0D1]">Database</dt>
                <dd className="font-mono-tabular text-xs font-semibold text-[#334666] dark:text-[#C4D3EA]">
                  {allRoutes.length.toLocaleString('nl-NL')} ritten · {stationCount} stations
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="inline-flex items-center gap-1.5 text-[#4B5D7A] dark:text-[#9BB0D1]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Volgende uitdaging</span>
                </dt>
                <dd className="font-mono-tabular font-semibold text-[#0F1B33] dark:text-white">
                  {countdown}
                </dd>
              </div>
            </dl>
          </div>

          {/* Scoring Rules */}
          <div className="flex-1 rounded-2xl border border-[#DDE4EE] bg-white p-5 dark:border-[#243454] dark:bg-[#152038]">
            <h3 className="font-display text-sm font-bold text-[#003082] dark:text-white">
              Spelregels &amp; puntentelling
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#425470] dark:text-[#A9BCD9]">
              Je ziet per ronde het vertrek- en aankomststation op de kaart. Schat de snelste
              reguliere treinreistijd en verdien extra punten met het overstapstation.
            </p>
            <dl className="mt-4 space-y-2.5 text-sm text-[#425470] dark:text-[#A9BCD9]">
              <div className="flex items-baseline justify-between gap-4 border-t border-[#EFF3F8] pt-2.5 dark:border-[#20304F]">
                <dt>Binnen ±5 minuten van de echte tijd</dt>
                <dd className="font-mono-tabular shrink-0 font-bold text-[#15803D] dark:text-[#4ADE80]">
                  1.000 pt
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-[#EFF3F8] pt-2.5 dark:border-[#20304F]">
                <dt>Juist overstapstation geraden</dt>
                <dd className="font-mono-tabular shrink-0 font-bold text-[#003082] dark:text-[#FFC917]">
                  +250 pt
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-[#EFF3F8] pt-2.5 dark:border-[#20304F]">
                <dt>Hint gebruiken (treinsoort &amp; overstappen)</dt>
                <dd className="font-mono-tabular shrink-0 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  -100 pt
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-[#EFF3F8] pt-2.5 dark:border-[#20304F]">
                <dt>Korte rit? Verzachte foutmarge</dt>
                <dd className="font-mono-tabular shrink-0 text-xs text-[#64748B] dark:text-[#8CA1C4]">
                  Min. 45m basis
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Bottom Full-Width Personal KPI Strip */}
      <section
        aria-label="Persoonlijk overzicht"
        className="grid grid-cols-2 gap-4 rounded-2xl border border-[#DDE4EE] bg-white p-5 sm:grid-cols-4 sm:p-6 dark:border-[#243454] dark:bg-[#152038]"
      >
        <div>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#8CA1C4]">Huidige reeks</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#003082] dark:text-white">
            {stats.currentStreak} {stats.currentStreak === 1 ? 'dag' : 'dagen'}
          </p>
        </div>
        <div className="sm:border-l sm:border-[#E6ECF4] sm:pl-6 dark:sm:border-[#243454]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#8CA1C4]">Survival-record</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#003082] dark:text-white">
            {survivalBest.bestRounds > 0 ? `${survivalBest.bestRounds} ritten` : '—'}
          </p>
        </div>
        <div className="sm:border-l sm:border-[#E6ECF4] sm:pl-6 dark:sm:border-[#243454]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#8CA1C4]">Gem. nauwkeurigheid</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#003082] dark:text-white">
            {stats.daysPlayed > 0 ? `${stats.averagePercentage}%` : '—'}
          </p>
        </div>
        <div className="sm:border-l sm:border-[#E6ECF4] sm:pl-6 dark:sm:border-[#243454]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#8CA1C4]">Medailles</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#003082] dark:text-white">
            {unlockedAchievementsCount} / {totalAchievementsCount}
          </p>
        </div>
      </section>
    </div>
  );
};
