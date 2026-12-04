import React, { useState } from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { HistoryMap, RouteItem } from '../types';
import { formatDutchDateForDay, getMaxScoreForDay } from '../utils/gameLogic';

interface ArchiveViewProps {
  todayDayNumber: number;
  history: HistoryMap;
  allRoutes: RouteItem[];
  onSelectDay: (dayNum: number) => void;
}

type ArchiveFilter = 'all' | 'unplayed' | 'played';

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  todayDayNumber,
  history,
  allRoutes,
  onSelectDay,
}) => {
  const [filter, setFilter] = useState<ArchiveFilter>('all');

  const allDays = Array.from({ length: todayDayNumber }, (_, i) => todayDayNumber - i);
  const playedCount = allDays.filter((d) => Boolean(history[String(d)])).length;
  const completionPct = todayDayNumber > 0 ? Math.round((playedCount / todayDayNumber) * 100) : 0;

  const filteredDays = allDays.filter((day) => {
    const isPlayed = Boolean(history[String(day)]);
    if (filter === 'played') return isPlayed;
    if (filter === 'unplayed') return !isPlayed;
    return true;
  });

  const filters: { id: ArchiveFilter; label: string }[] = [
    { id: 'all', label: `Alle (${todayDayNumber})` },
    { id: 'unplayed', label: `Te spelen (${todayDayNumber - playedCount})` },
    { id: 'played', label: `Gespeeld (${playedCount})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#DDE4EE] bg-white p-6 sm:flex-row sm:items-end sm:justify-between sm:p-7 dark:border-[#243454] dark:bg-[#152038]">
        <div>
          <p className="text-xs font-semibold text-[#64748B] dark:text-[#8CA1C4]">
            Speelgeschiedenis · {playedCount} van {todayDayNumber} dagen voltooid ({completionPct}%)
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold text-[#003082] sm:text-3xl dark:text-white">
            Spoor-dle Archief
          </h1>
          <p className="mt-1 text-sm text-[#4B5D7A] dark:text-[#9BB0D1]">
            Speel gemiste dagelijkse uitdagingen alsnog of bekijk je eerdere scores terug.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter archief"
          className="inline-flex self-start rounded-lg bg-[#EFF3F8] p-1 sm:self-auto dark:bg-[#0D1526]"
        >
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === f.id
                  ? 'bg-white text-[#003082] shadow-xs dark:bg-[#1E2E52] dark:text-[#FFC917]'
                  : 'text-[#526582] hover:text-[#003082] dark:text-[#8CA1C4] dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredDays.length === 0 ? (
        <div className="rounded-2xl border border-[#DDE4EE] bg-white p-10 text-center dark:border-[#243454] dark:bg-[#152038]">
          <p className="text-sm font-medium text-[#4B5D7A] dark:text-[#9BB0D1]">
            {filter === 'played'
              ? 'Je hebt nog geen dagelijkse uitdaging voltooid. Start vandaag met Dag #' +
                todayDayNumber +
                '!'
              : 'Alle beschikbare dagen zijn al gespeeld — indrukwekkend!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredDays.map((day) => {
            const saved = history[String(day)];
            const isToday = day === todayDayNumber;
            const total = saved
              ? saved.reduce((sum, s) => sum + s.timeScore + s.bonusScore, 0)
              : null;
            const maxScore = saved ? getMaxScoreForDay(day, allRoutes) : null;

            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003082] ${
                  saved
                    ? 'border-[#BBE5C8] bg-[#F4FBF6] hover:border-[#15803D] dark:border-[#1F4A33] dark:bg-[#11261E] dark:hover:border-[#4ADE80]'
                    : isToday
                      ? 'border-[#FFC917] bg-[#FFFBEB] hover:border-[#003082] dark:border-[#FFC917]/60 dark:bg-[#20231A]'
                      : 'border-[#DDE4EE] bg-white hover:border-[#003082] dark:border-[#243454] dark:bg-[#152038] dark:hover:border-[#FFC917]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tabular text-sm font-bold text-[#003082] dark:text-white">
                      Dag #{day}
                    </span>
                    <p className="text-xs text-[#64748B] dark:text-[#8CA1C4]">
                      {isToday ? 'Vandaag' : formatDutchDateForDay(day)}
                    </p>
                  </div>
                  {saved ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-colors group-hover:text-[#003082] dark:group-hover:text-[#FFC917]" />
                  )}
                </div>

                <div className="mt-4 pt-2 text-xs">
                  {total !== null && maxScore !== null ? (
                    <span className="font-mono-tabular font-bold text-[#15803D] dark:text-[#4ADE80]">
                      {total.toLocaleString('nl-NL')} / {maxScore.toLocaleString('nl-NL')} pt
                    </span>
                  ) : (
                    <span className="font-semibold text-[#003082] dark:text-[#FFC917]">
                      Speel uitdaging
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
