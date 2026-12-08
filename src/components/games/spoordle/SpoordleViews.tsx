import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  EyeOff,
  Flame,
  Infinity as InfinityIcon,
  Play,
  Share2,
  Target,
  TrainFront,
  Trophy,
} from 'lucide-react';
import { Lang } from '../../../data/i18n';
import {
  PracticeDifficulty,
  PracticeFilter,
  SPOORDLE_ROUTES,
  filterPracticeRoutes,
  formatShortDateForDay,
  generateDailyRoutes,
  getAllStations,
  getRouteComposition,
} from '../../../engine/spoordleLogic';
import {
  SpoordleDayRecord,
  SpoordleInProgressRun,
  SpoordleStatsSummary,
} from '../../../utils/spoordleStorage';

interface SpoordleHomeViewProps {
  lang: Lang;
  todayDayNum: number;
  countdown: string;
  todayRecord: SpoordleDayRecord | null;
  todayInProgress: SpoordleInProgressRun | null;
  survivalBestStreak: number;
  practiceFilter: PracticeFilter;
  practiceDifficulty: PracticeDifficulty;
  blindMode: boolean;
  onChangePracticeFilter: (f: PracticeFilter) => void;
  onChangePracticeDifficulty: (d: PracticeDifficulty) => void;
  onChangeBlindMode: (v: boolean) => void;
  onStartToday: () => void;
  onViewTodayResult: () => void;
  onStartSurvival: () => void;
  onStartFriendChallenge: () => void;
  onStartPractice: () => void;
}

export const SpoordleHomeView: React.FC<SpoordleHomeViewProps> = ({
  lang,
  todayDayNum,
  countdown,
  todayRecord,
  todayInProgress,
  survivalBestStreak,
  practiceFilter,
  practiceDifficulty,
  blindMode,
  onChangePracticeFilter,
  onChangePracticeDifficulty,
  onChangeBlindMode,
  onStartToday,
  onViewTodayResult,
  onStartSurvival,
  onStartFriendChallenge,
  onStartPractice,
}) => {
  const todayRoutes = useMemo(() => generateDailyRoutes(todayDayNum), [todayDayNum]);
  const composition = useMemo(() => getRouteComposition(todayRoutes), [todayRoutes]);
  const stationCount = useMemo(() => getAllStations(SPOORDLE_ROUTES).length, []);
  const matchingPracticeCount = useMemo(
    () => filterPracticeRoutes(SPOORDLE_ROUTES, practiceFilter, practiceDifficulty).length,
    [practiceFilter, practiceDifficulty]
  );

  const shortDate = formatShortDateForDay(todayDayNum, lang);
  const completedRoundsInProgress = todayInProgress ? todayInProgress.scores.filter(Boolean).length : 0;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left Main Hero & Modes Card */}
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7 dark:border-[#243247] dark:bg-[#111B2E]">
        <p className="text-xs font-medium text-[#526582] dark:text-[#94A3B8]">
          {lang === 'nl'
            ? `Dag #${todayDayNum} · ${shortDate} · ${SPOORDLE_ROUTES.length.toLocaleString('nl-NL')} Nederlandse trajecten`
            : `Day #${todayDayNum} · ${shortDate} · ${SPOORDLE_ROUTES.length.toLocaleString('en-US')} Dutch rail routes`}
        </p>

        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#003082] sm:text-4xl dark:text-white">
          {lang === 'nl'
            ? 'Hoe goed ken jij het Nederlandse spoor?'
            : 'How well do you know the Dutch railways?'}
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#425470] sm:text-base dark:text-[#CBD5E1]">
          {lang === 'nl'
            ? 'Schat de NS-reistijd tussen vijf Nederlandse stations, verdien tot 1.000 punten per traject en pak 250 bonuspunten door het juiste overstapstation te raden.'
            : 'Estimate NS train travel times between five Dutch stations, earn up to 1,000 points per route, and grab 250 bonus points by guessing the transfer station.'}
        </p>

        {/* Daily Challenge CTA Strip */}
        <div className="mt-6 flex flex-col gap-4 border-y border-[#E6ECF4] py-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#243247]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#003082] dark:text-[#93C5FD]">
              {lang === 'nl'
                ? `Dagelijkse Uitdaging #${todayDayNum}`
                : `Daily Challenge #${todayDayNum}`}
            </h2>
            <p className="mt-0.5 text-xs text-[#526582] dark:text-[#94A3B8]">
              {todayRecord
                ? lang === 'nl'
                  ? `Voltooid · Score: ${todayRecord.totalScore.toLocaleString('nl-NL')} / ${todayRecord.maxScore.toLocaleString('nl-NL')} pt`
                  : `Completed · Score: ${todayRecord.totalScore.toLocaleString('nl-NL')} / ${todayRecord.maxScore.toLocaleString('nl-NL')} pts`
                : todayInProgress
                  ? lang === 'nl'
                    ? `Bezig (${completedRoundsInProgress}/5 ritten afgerond) · Voortgang opgeslagen`
                    : `In progress (${completedRoundsInProgress}/5 routes done) · Progress saved`
                  : lang === 'nl'
                    ? '5 vaste trajecten · Voortgang wordt automatisch opgeslagen'
                    : '5 fixed routes · Progress saves automatically'}
            </p>
          </div>

          <button
            type="button"
            data-testid="spoordle-play-today-btn"
            onClick={todayRecord ? onViewTodayResult : onStartToday}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFC917] px-6 text-sm font-bold text-[#003082] shadow-xs transition-colors hover:bg-[#eab60e]"
          >
            <span>
              {todayRecord
                ? lang === 'nl'
                  ? 'Bekijk uitslag'
                  : 'View result'
                : todayInProgress
                  ? lang === 'nl'
                    ? 'Hervat rit'
                    : 'Resume run'
                  : lang === 'nl'
                    ? 'Speel vandaag'
                    : 'Play today'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Side-by-side: Blijf op het spoor (Survival) & Daag een vriend uit */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Survival */}
          <div className="flex flex-col justify-between rounded-xl border border-[#DDE4EE] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#003082] dark:text-white">
                  <Flame className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                  {lang === 'nl' ? 'Blijf op het spoor' : 'Stay on Track'}
                </span>
                {survivalBestStreak > 0 && (
                  <span className="font-mono-tabular rounded bg-[#EEF3FA] px-2 py-0.5 text-[11px] font-semibold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
                    {lang === 'nl' ? `Record: ${survivalBestStreak}` : `Best: ${survivalBestStreak}`}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526582] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Survival met 3 levens. Zit je er meer dan 15 min naast, dan verlies je een leven.'
                  : 'Survival with 3 lives. Miss by more than 15 minutes and you lose a life.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="spoordle-start-survival-btn"
              onClick={onStartSurvival}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#003082] px-4 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <span>{lang === 'nl' ? 'Start Survival' : 'Start Survival'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Friend Challenge */}
          <div className="flex flex-col justify-between rounded-xl border border-[#DDE4EE] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div>
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#003082] dark:text-white">
                <Share2 className="h-4 w-4 text-[#003082] dark:text-[#60A5FA]" aria-hidden="true" />
                {lang === 'nl' ? 'Daag een vriend uit' : 'Challenge a friend'}
              </span>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526582] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Speel 5 vaste willekeurige ritten en deel de link zodat een vriend jouw score kan verslaan.'
                  : 'Play 5 fixed random routes and share the link so a friend can try to beat your score.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="spoordle-friend-challenge-btn"
              onClick={onStartFriendChallenge}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#151F32] dark:text-[#93C5FD] dark:hover:border-[#60A5FA] dark:hover:bg-[#1E293B]"
            >
              <span>
                {lang === 'nl' ? 'Maak vriendenuitdaging' : 'Create friend challenge'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Oefenmodus Section */}
        <div className="mt-6 border-t border-[#E6ECF4] pt-5 dark:border-[#243247]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-display text-base font-bold text-[#003082] dark:text-white">
              <InfinityIcon className="h-4 w-4 text-[#003082] dark:text-[#60A5FA]" aria-hidden="true" />
              {lang === 'nl' ? 'Oefenmodus' : 'Practice Mode'}
            </span>
            <span className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">
              {matchingPracticeCount.toLocaleString('nl-NL')}{' '}
              {lang === 'nl' ? 'ritten beschikbaar' : 'routes available'}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-[#EFF3F8] p-1 text-xs dark:bg-[#1E293B]">
              {(
                [
                  { id: 'all', nl: 'Alle ritten', en: 'All routes' },
                  { id: 'direct', nl: 'Rechtstreeks', en: 'Direct' },
                  { id: 'transfer', nl: 'Met overstap', en: 'With transfer' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePracticeFilter(opt.id)}
                  className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                    practiceFilter === opt.id
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526582] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap rounded-lg bg-[#EFF3F8] p-1 text-xs dark:bg-[#1E293B]">
              {(
                [
                  { id: 'all', nl: 'Heel NL', en: 'All NL' },
                  { id: 'major', nl: 'Grote stations', en: 'Major hubs' },
                  { id: 'short', nl: 'Kort ≤45m', en: 'Short ≤45m' },
                  { id: 'long', nl: 'Lang ≥90m', en: 'Long ≥90m' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePracticeDifficulty(opt.id)}
                  className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors ${
                    practiceDifficulty === opt.id
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                      : 'text-[#526582] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {lang === 'nl' ? opt.nl : opt.en}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#425470] select-none dark:text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={blindMode}
                onChange={(e) => onChangeBlindMode(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#003082]"
              />
              <EyeOff className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              <span>
                {lang === 'nl'
                  ? 'Moeilijke modus (kaart verborgen)'
                  : 'Blind mode (hide map)'}
              </span>
            </label>

            <button
              type="button"
              data-testid="spoordle-start-practice-btn"
              onClick={onStartPractice}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Start oefenreeks' : 'Start practice set'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Vandaag op het bord + Spelregels & puntentelling */}
      <div className="space-y-5 lg:col-span-5">
        {/* Vandaag op het bord */}
        <section className="overflow-hidden rounded-2xl border border-[#DDE4EE] bg-white shadow-xs dark:border-[#243247] dark:bg-[#111B2E]">
          <div className="flex items-center justify-between bg-[#003082] px-5 py-3.5 text-white">
            <h2 className="font-display text-sm font-bold tracking-tight">
              {lang === 'nl' ? 'Vandaag op het bord' : 'On the board today'}
            </h2>
            <span className="font-mono-tabular text-sm font-bold text-[#FFC917]">
              #{todayDayNum}
            </span>
          </div>

          <dl className="divide-y divide-[#EFF3F8] px-5 text-sm dark:divide-[#1E293B]">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="text-[#526582] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Samenstelling reeks' : 'Route mix'}
              </dt>
              <dd className="font-semibold text-[#0F1B33] dark:text-white">
                {lang === 'nl'
                  ? `${composition.directCount} rechtstreeks · ${composition.transferCount} met overstap`
                  : `${composition.directCount} direct · ${composition.transferCount} transfer`}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="text-[#526582] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Maximaal haalbaar' : 'Max possible'}
              </dt>
              <dd className="font-mono-tabular font-bold text-[#003082] dark:text-[#93C5FD]">
                {composition.maxScore.toLocaleString('nl-NL')} pt
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="text-[#526582] dark:text-[#94A3B8]">Database</dt>
              <dd className="font-mono-tabular font-semibold text-[#0F1B33] dark:text-white">
                {SPOORDLE_ROUTES.length.toLocaleString('nl-NL')}{' '}
                {lang === 'nl' ? 'ritten' : 'routes'} · {stationCount} stations
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="inline-flex items-center gap-1.5 text-[#526582] dark:text-[#94A3B8]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Volgende uitdaging' : 'Next challenge'}</span>
              </dt>
              <dd className="font-mono-tabular font-semibold text-[#0F1B33] dark:text-white">
                {countdown}
              </dd>
            </div>
          </dl>
        </section>

        {/* Spelregels & puntentelling */}
        <section className="rounded-2xl border border-[#DDE4EE] bg-white p-5 shadow-xs dark:border-[#243247] dark:bg-[#111B2E]">
          <h2 className="font-display text-sm font-bold text-[#003082] dark:text-[#93C5FD]">
            {lang === 'nl' ? 'Spelregels & puntentelling' : 'Rules & scoring'}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#526582] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Je ziet per ronde het vertrek- en aankomststation op de kaart. Schat de snelste reguliere treinreistijd en verdien extra punten met het overstapstation.'
              : 'Each round shows the departure and arrival station on the map. Estimate the fastest regular NS train travel time and earn bonus points with the transfer station.'}
          </p>

          <dl className="mt-4 divide-y divide-[#EFF3F8] text-xs dark:divide-[#1E293B]">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-[#334666] dark:text-[#CBD5E1]">
                {lang === 'nl'
                  ? 'Binnen ±5 minuten van de echte tijd'
                  : 'Within ±5 minutes of actual time'}
              </dt>
              <dd className="font-mono-tabular shrink-0 font-bold text-[#15803D] dark:text-[#5EEAD4]">
                1.000 pt
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-[#334666] dark:text-[#CBD5E1]">
                {lang === 'nl'
                  ? 'Juist overstapstation geraden'
                  : 'Correct transfer station guessed'}
              </dt>
              <dd className="font-mono-tabular shrink-0 font-bold text-[#003082] dark:text-[#93C5FD]">
                +250 pt
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-[#334666] dark:text-[#CBD5E1]">
                {lang === 'nl'
                  ? 'Hint gebruiken (treinsoort & overstappen)'
                  : 'Use hint (train type & transfers)'}
              </dt>
              <dd className="font-mono-tabular shrink-0 font-bold text-[#B45309] dark:text-[#FBBF24]">
                -100 pt
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-[#334666] dark:text-[#CBD5E1]">
                {lang === 'nl'
                  ? 'Korte rit? Verzachte foutmarge'
                  : 'Short trip? Softened error margin'}
              </dt>
              <dd className="font-mono-tabular shrink-0 font-semibold text-[#526582] dark:text-[#94A3B8]">
                {lang === 'nl' ? 'Min. 45m basis' : 'Min. 45m base'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};

interface SpoordleArchiveViewProps {
  lang: Lang;
  todayDayNum: number;
  history: Record<number, SpoordleDayRecord>;
  inProgressMap: Record<number, SpoordleInProgressRun>;
  onPlayDay: (dayNum: number) => void;
  onViewDayResult: (dayNum: number) => void;
}

export const SpoordleArchiveView: React.FC<SpoordleArchiveViewProps> = ({
  lang,
  todayDayNum,
  history,
  inProgressMap,
  onPlayDay,
  onViewDayResult,
}) => {
  const [filter, setFilter] = useState<'all' | 'unplayed' | 'completed'>('all');

  const allDays = useMemo(() => {
    const list: number[] = [];
    for (let d = todayDayNum; d >= 1; d--) {
      list.push(d);
    }
    return list;
  }, [todayDayNum]);

  const filteredDays = useMemo(() => {
    return allDays.filter((d) => {
      const done = Boolean(history[d]);
      if (filter === 'completed') return done;
      if (filter === 'unplayed') return !done;
      return true;
    });
  }, [allDays, history, filter]);

  const completedCount = Object.keys(history).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE4EE] bg-white p-5 dark:border-[#243247] dark:bg-[#111B2E]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#003082] dark:text-white">
            {lang === 'nl' ? 'Spoor-dle Archief' : 'Spoor-dle Archive'}
          </h1>
          <p className="mt-0.5 text-xs text-[#526582] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? `Speel alle voorgaande dagen vanaf Dag #1 (14 aug 2026) · ${completedCount}/${todayDayNum} voltooid`
              : `Replay every previous day since Day #1 (14 Aug 2026) · ${completedCount}/${todayDayNum} completed`}
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EFF3F8] p-1 text-xs dark:bg-[#1E293B]">
          {(
            [
              { id: 'all', nl: 'Alle dagen', en: 'All days' },
              { id: 'unplayed', nl: 'Nog spelen', en: 'Unplayed' },
              { id: 'completed', nl: 'Voltooid', en: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-white text-[#003082] shadow-xs dark:bg-[#0F172A] dark:text-[#93C5FD]'
                  : 'text-[#526582] hover:text-[#003082] dark:text-[#94A3B8] dark:hover:text-white'
              }`}
            >
              {lang === 'nl' ? tab.nl : tab.en}
            </button>
          ))}
        </div>
      </div>

      {filteredDays.length === 0 ? (
        <div className="rounded-2xl border border-[#DDE4EE] bg-white p-10 text-center text-sm text-[#64748B] dark:border-[#243247] dark:bg-[#111B2E] dark:text-[#94A3B8]">
          {lang === 'nl'
            ? 'Geen dagen gevonden voor dit filter.'
            : 'No days match this filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDays.map((dayNum) => {
            const rec = history[dayNum];
            const prog = inProgressMap[dayNum];
            const comp = getRouteComposition(generateDailyRoutes(dayNum));
            const isToday = dayNum === todayDayNum;
            const dateLabel = formatShortDateForDay(dayNum, lang);

            return (
              <div
                key={dayNum}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  rec
                    ? 'border-[#0D9488]/40 bg-[#F2FBF7] dark:border-[#14B8A6]/40 dark:bg-[#0D2A29]/60'
                    : 'border-[#DDE4EE] bg-white dark:border-[#243247] dark:bg-[#111B2E]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-sm font-bold text-[#003082] dark:text-[#93C5FD]">
                      {lang === 'nl' ? `Dag #${dayNum}` : `Day #${dayNum}`}
                      {isToday && (
                        <span className="ml-2 rounded bg-[#FFC917] px-1.5 py-0.5 text-[10px] font-bold text-[#003082]">
                          {lang === 'nl' ? 'Vandaag' : 'Today'}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {dateLabel}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#526582] dark:text-[#94A3B8]">
                    {lang === 'nl'
                      ? `${comp.directCount} rechtstreeks · ${comp.transferCount} met overstap · Max ${comp.maxScore.toLocaleString('nl-NL')} pt`
                      : `${comp.directCount} direct · ${comp.transferCount} transfer · Max ${comp.maxScore.toLocaleString('nl-NL')} pts`}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E6ECF4] pt-3 dark:border-[#243247]">
                  {rec ? (
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-bold text-[#047857] dark:text-[#5EEAD4]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {rec.totalScore.toLocaleString('nl-NL')} / {rec.maxScore.toLocaleString('nl-NL')} pt
                    </span>
                  ) : prog ? (
                    <span className="font-mono-tabular text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                      {lang === 'nl'
                        ? `Bezig (${prog.scores.filter(Boolean).length}/5)`
                        : `In progress (${prog.scores.filter(Boolean).length}/5)`}
                    </span>
                  ) : (
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl' ? 'Niet gespeeld' : 'Not played'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => (rec ? onViewDayResult(dayNum) : onPlayDay(dayNum))}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      rec
                        ? 'border border-[#0D9488]/40 bg-white text-[#047857] hover:bg-[#ECFDF5] dark:border-[#14B8A6]/40 dark:bg-[#0B1220] dark:text-[#5EEAD4] dark:hover:bg-[#134E4A]/40'
                        : 'bg-[#003082] text-white hover:bg-[#002363] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]'
                    }`}
                  >
                    {rec
                      ? lang === 'nl'
                        ? 'Bekijk'
                        : 'View'
                      : prog
                        ? lang === 'nl'
                          ? 'Hervat'
                          : 'Resume'
                        : lang === 'nl'
                          ? 'Speel'
                          : 'Play'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SpoordleStatsViewProps {
  lang: Lang;
  stats: SpoordleStatsSummary;
  history: Record<number, SpoordleDayRecord>;
  onViewDayResult: (dayNum: number) => void;
}

export const SpoordleStatsView: React.FC<SpoordleStatsViewProps> = ({
  lang,
  stats,
  history,
  onViewDayResult,
}) => {
  const recentRecords = useMemo(
    () => Object.values(history).sort((a, b) => b.dayNum - a.dayNum).slice(0, 12),
    [history]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 dark:border-[#243247] dark:bg-[#111B2E]">
        <h1 className="font-display text-2xl font-bold text-[#003082] dark:text-white">
          {lang === 'nl' ? 'Spoor-dle Statistieken' : 'Spoor-dle Statistics'}
        </h1>
        <p className="mt-0.5 text-xs text-[#526582] dark:text-[#94A3B8]">
          {lang === 'nl'
            ? 'Jouw persoonlijke prestaties over alle dagelijkse NS-reeksen en Survival.'
            : 'Your personal performance across all daily NS challenges and Survival.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <TrainFront className="h-3.5 w-3.5 text-[#003082] dark:text-[#60A5FA]" />
              <span>{lang === 'nl' ? 'Dagen gespeeld' : 'Days played'}</span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#0F1B33] dark:text-white">
              {stats.daysPlayed}
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Target className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>{lang === 'nl' ? 'Gemiddelde score' : 'Average score'}</span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#0F1B33] dark:text-white">
              {stats.avgScore.toLocaleString('nl-NL')} <span className="text-xs font-medium text-[#64748B]">pt</span>
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Trophy className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" />
              <span>{lang === 'nl' ? 'Beste dagscore' : 'Best daily score'}</span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#003082] dark:text-[#FFC917]">
              {stats.bestScore.toLocaleString('nl-NL')} <span className="text-xs font-medium text-[#64748B]">pt</span>
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Flame className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F87171]" />
              <span>{lang === 'nl' ? 'Dagreeks' : 'Daily streak'}</span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#0F1B33] dark:text-white">
              {stats.currentStreak}
              <span className="ml-1.5 text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
                ({lang === 'nl' ? 'max' : 'best'} {stats.maxStreak})
              </span>
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Gem. tijdafwijking' : 'Avg time error'}
            </span>
            <p className="font-mono-tabular mt-1 text-xl font-bold text-[#0F1B33] dark:text-white">
              ±{stats.avgDiffMinutes} min
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Perfecte ritten (≤5m)' : 'Perfect routes (≤5m)'}
            </span>
            <p className="font-mono-tabular mt-1 text-xl font-bold text-[#15803D] dark:text-[#5EEAD4]">
              {stats.perfectCount} / {stats.totalRoutesPlayed}
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Overstap goed' : 'Transfer accuracy'}
            </span>
            <p className="font-mono-tabular mt-1 text-xl font-bold text-[#003082] dark:text-[#93C5FD]">
              {stats.transferAccuracyPct}%{' '}
              <span className="text-xs font-normal text-[#64748B]">
                ({stats.transferCorrect}/{stats.transferTotal})
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-4 dark:border-[#243247] dark:bg-[#0B1220]">
            <div className="flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Award className="h-3.5 w-3.5 text-[#D97706] dark:text-[#FFC917]" />
              <span>{lang === 'nl' ? 'Survival record' : 'Survival best'}</span>
            </div>
            <p className="font-mono-tabular mt-1 text-xl font-bold text-[#0F1B33] dark:text-white">
              {stats.survivalBestStreak}{' '}
              <span className="text-xs font-normal text-[#64748B]">
                {lang === 'nl' ? 'ritten' : 'routes'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Recent Completed Days */}
      <div className="rounded-2xl border border-[#DDE4EE] bg-white p-6 dark:border-[#243247] dark:bg-[#111B2E]">
        <h2 className="font-display text-base font-bold text-[#003082] dark:text-[#93C5FD]">
          {lang === 'nl' ? 'Recente dagelijkse resultaten' : 'Recent daily results'}
        </h2>
        {recentRecords.length === 0 ? (
          <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'Nog geen dagelijkse reeksen voltooid. Speel de uitdaging van vandaag om je statistieken op te bouwen.'
              : 'No daily runs completed yet. Play today’s challenge to start tracking your stats.'}
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#EFF3F8] dark:divide-[#1E293B]">
            {recentRecords.map((rec) => {
              const pct = rec.maxScore > 0 ? Math.round((rec.totalScore / rec.maxScore) * 100) : 0;
              return (
                <div
                  key={rec.dayNum}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <span className="font-mono-tabular font-bold text-[#003082] dark:text-[#93C5FD]">
                      #{rec.dayNum}
                    </span>
                    <span className="ml-2 text-[#526582] dark:text-[#94A3B8]">
                      {formatShortDateForDay(rec.dayNum, lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-tabular font-bold text-[#0F1B33] dark:text-white">
                      {rec.totalScore.toLocaleString('nl-NL')} / {rec.maxScore.toLocaleString('nl-NL')} pt ({pct}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewDayResult(rec.dayNum)}
                      className="text-xs font-semibold text-[#003082] hover:underline dark:text-[#93C5FD]"
                    >
                      {lang === 'nl' ? 'Details →' : 'Details →'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
