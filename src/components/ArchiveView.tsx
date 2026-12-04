import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { GAMES_CATALOG, GameId, Lang, UI_TEXT, getGameName } from '../data/i18n';
import { getTodayDateString } from '../engine/geoMath';
import { DailyProgressMap } from '../utils/storage';

interface ArchiveViewProps {
  lang: Lang;
  dailyProgress: DailyProgressMap;
  onPlayArchive: (gameId: GameId, dateStr: string) => void;
}

interface ArchiveEntry {
  date: string;
  available: boolean;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  lang,
  dailyProgress,
  onPlayArchive,
}) => {
  const t = UI_TEXT[lang];
  const today = getTodayDateString();
  const [selectedGame, setSelectedGame] = useState<GameId>('spoordle');
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)));
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);

  const monthStr = `${year}-${String(month).padStart(2, '0')}`;

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/archive/${selectedGame}?month=${monthStr}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { entries?: ArchiveEntry[] } | null) => {
        if (!active) return;
        if (data?.entries) {
          setEntries(data.entries);
        } else {
          // Offline fallback calendar generation
          const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
          const list: ArchiveEntry[] = [];
          for (let d = 1; d <= daysInMonth; d++) {
            const ds = `${monthStr}-${String(d).padStart(2, '0')}`;
            list.push({ date: ds, available: ds <= today });
          }
          setEntries(list);
        }
      })
      .catch(() => {
        if (!active) return;
        const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const list: ArchiveEntry[] = [];
        for (let d = 1; d <= daysInMonth; d++) {
          const ds = `${monthStr}-${String(d).padStart(2, '0')}`;
          list.push({ date: ds, available: ds <= today });
        }
        setEntries(list);
      });
    return () => {
      active = false;
    };
  }, [selectedGame, monthStr, year, month, today]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
    setYear(dt.getUTCFullYear());
    setMonth(dt.getUTCMonth() + 1);
  };

  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    lang === 'nl' ? 'nl-NL' : 'en-US',
    { month: 'long', year: 'numeric', timeZone: 'UTC' }
  );

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-8 border-b border-[#E2E7EE] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D]">
          {t.archiveTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#526075]">{t.archiveSubtitle}</p>
      </div>

      {/* Game Selector Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {GAMES_CATALOG.map((g) => {
          const active = g.id === selectedGame;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGame(g.id)}
              className={`h-10 rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#003082] text-white'
                  : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8]'
              }`}
            >
              {getGameName(g, lang)}
            </button>
          );
        })}
      </div>

      {/* Month Calendar Card */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold capitalize text-[#0F1B2D]">{monthLabel}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DCE6] text-[#0F1B2D] hover:bg-[#F1F4F8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DCE6] text-[#0F1B2D] hover:bg-[#F1F4F8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
          {entries.map((entry) => {
            const dayNum = Number(entry.date.slice(8, 10));
            const record = dailyProgress[entry.date]?.[selectedGame];
            const completed = record?.status === 'completed';

            return (
              <button
                key={entry.date}
                type="button"
                disabled={!entry.available}
                onClick={() => onPlayArchive(selectedGame, entry.date)}
                className={`flex min-h-[72px] flex-col items-center justify-center rounded-xl border p-2.5 transition-colors ${
                  !entry.available
                    ? 'cursor-not-allowed border-[#EDF1F6] bg-[#F7F8FA] text-[#CBD5E1]'
                    : completed
                      ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F1B2D] hover:bg-[#D1FAE5]'
                      : 'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:border-[#003082] hover:bg-[#EEF3FA]'
                }`}
              >
                <span className="font-mono text-base font-bold tabular-nums">{dayNum}</span>
                {completed ? (
                  <span className="mt-1 inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[#0D9488] tabular-nums">
                    <Check className="h-3 w-3" /> {record.score}
                  </span>
                ) : entry.available ? (
                  <span className="mt-1 text-[11px] text-[#64748B]">
                    {entry.date === today ? (lang === 'nl' ? 'Vandaag' : 'Today') : 'Play'}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
