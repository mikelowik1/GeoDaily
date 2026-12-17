import React, { useMemo, useState } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Search, X, Zap } from 'lucide-react';
import {
  GAMES_CATALOG,
  GAME_CATEGORIES,
  GameCategoryFilter,
  GameId,
  Lang,
  UI_TEXT,
  getDifficultyLabel,
  getGameFormat,
  getGameName,
} from '../data/i18n';
import { generateMiniDailyGames, normalizeStoredGameScore } from '../engine/hubHelpers';
import { getTodayDateString } from '../engine/geoMath';
import { DailyProgressMap } from '../utils/storage';

interface ArchiveViewProps {
  lang: Lang;
  dailyProgress: DailyProgressMap;
  onPlayArchive: (gameId: GameId, dateStr: string) => void;
  onPlayArchiveMiniDaily: (dateStr: string) => void;
}

interface ArchiveEntry {
  date: string;
  available: boolean;
}

type ArchiveMode = GameId | 'mini_daily';

const WEEKDAYS_NL = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  lang,
  dailyProgress,
  onPlayArchive,
  onPlayArchiveMiniDaily,
}) => {
  const t = UI_TEXT[lang];
  const today = getTodayDateString();
  const todayYear = Number(today.slice(0, 4));
  const todayMonth = Number(today.slice(5, 7));

  const [selectedMode, setSelectedMode] = useState<ArchiveMode>('mini_daily');
  const [categoryFilter, setCategoryFilter] = useState<GameCategoryFilter>('all');
  const [gameSearch, setGameSearch] = useState('');
  const [year, setYear] = useState(() => todayYear);
  const [month, setMonth] = useState(() => todayMonth);
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;
  const isCurrentMonth = year === todayYear && month === todayMonth;

  const entries = useMemo<ArchiveEntry[]>(() => {
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const list: ArchiveEntry[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${monthStr}-${String(d).padStart(2, '0')}`;
      list.push({ date: ds, available: ds <= today });
    }
    return list;
  }, [monthStr, year, month, today]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
    const nextY = dt.getUTCFullYear();
    const nextM = dt.getUTCMonth() + 1;
    // Prevent browsing into future months beyond today
    if (nextY > todayYear || (nextY === todayYear && nextM > todayMonth)) return;
    setYear(nextY);
    setMonth(nextM);
  };

  const jumpToToday = () => {
    setYear(todayYear);
    setMonth(todayMonth);
  };

  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    lang === 'nl' ? 'nl-NL' : 'en-US',
    { month: 'long', year: 'numeric', timeZone: 'UTC' }
  );

  // Monday = 0, Tuesday = 1, ..., Sunday = 6
  const leadingEmptyDays = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    return (firstDayUtc + 6) % 7;
  }, [year, month]);

  const filteredGames = useMemo(() => {
    const byCat =
      categoryFilter === 'all'
        ? GAMES_CATALOG
        : GAMES_CATALOG.filter((g) => g.category === categoryFilter);
    const q = gameSearch.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter((g) =>
      `${g.nameNl} ${g.nameEn} ${g.subtitleNl} ${g.subtitleEn}`.toLowerCase().includes(q)
    );
  }, [categoryFilter, gameSearch]);

  const selectedGameMeta = useMemo(
    () =>
      selectedMode === 'mini_daily'
        ? null
        : GAMES_CATALOG.find((g) => g.id === selectedMode) ?? null,
    [selectedMode]
  );

  const monthStats = useMemo(() => {
    let availableCount = 0;
    let completedCount = 0;
    for (const entry of entries) {
      if (!entry.available) continue;
      availableCount += 1;
      if (selectedMode === 'mini_daily') {
        const miniIds = generateMiniDailyGames(entry.date);
        const dayMap = dailyProgress[entry.date] ?? {};
        const done = miniIds.filter((id) => dayMap[id]?.status === 'completed').length;
        if (done === miniIds.length) completedCount += 1;
      } else {
        if (dailyProgress[entry.date]?.[selectedMode]?.status === 'completed') {
          completedCount += 1;
        }
      }
    }
    const pct = availableCount > 0 ? Math.round((completedCount / availableCount) * 100) : 0;
    return { availableCount, completedCount, pct };
  }, [entries, selectedMode, dailyProgress]);

  const weekdays = lang === 'nl' ? WEEKDAYS_NL : WEEKDAYS_EN;

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-12 pt-7 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#E2E7EE] pb-5 sm:flex-row sm:items-end dark:border-[#243248]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D] dark:text-[#F1F5F9]">
            {t.archiveTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">{t.archiveSubtitle}</p>
        </div>

        {/* Compact Mode Selector Dropdown + Mini Daily Shortcut */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedMode('mini_daily')}
            data-testid="archive-mini-daily-tab"
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
              selectedMode === 'mini_daily'
                ? 'bg-[#FFC917] text-[#003082]'
                : 'border border-[#D4DCE6] bg-white text-[#003082] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#FFC917] dark:hover:bg-[#162238]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.miniDaily}</span>
          </button>

          <select
            aria-label={lang === 'nl' ? 'Kies archiefspel' : 'Select archive game'}
            data-testid="archive-game-select"
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value as ArchiveMode)}
            className="h-10 min-w-[210px] rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] focus:border-[#003082] focus:outline-none dark:border-[#243248] dark:bg-[#111B2E] dark:text-white dark:focus:border-[#60A5FA]"
          >
            <option value="mini_daily">
              ⚡ {t.miniDaily} ({lang === 'nl' ? '5 dagspellen' : '5 daily games'})
            </option>
            {GAME_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
              <optgroup key={cat.id} label={lang === 'nl' ? cat.labelNl : cat.labelEn}>
                {GAMES_CATALOG.filter((g) => g.category === cat.id).map((g) => (
                  <option key={g.id} value={g.id}>
                    {getGameName(g, lang)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {/* Streamlined Filter + Horizontal Scrollable Game Strip */}
      <div className="mb-5 rounded-2xl border border-[#D4DCE6] bg-white p-3.5 dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {GAME_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`h-8 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#003082] text-white dark:bg-[#1E3A6E] dark:text-[#FFC917]'
                      : 'bg-[#F8FAFC] text-[#526075] hover:bg-[#EEF3FA] hover:text-[#0F1B2D] dark:bg-[#0D1627] dark:text-[#94A3B8] dark:hover:bg-[#162238] dark:hover:text-white'
                  }`}
                >
                  {lang === 'nl' ? cat.labelNl : cat.labelEn}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-48">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={gameSearch}
              onChange={(e) => setGameSearch(e.target.value)}
              placeholder={lang === 'nl' ? 'Filter spel…' : 'Filter game…'}
              aria-label={lang === 'nl' ? 'Filter archiefspellen' : 'Filter archive games'}
              className="h-8 w-full rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] pl-8 pr-7 text-xs text-[#0F1B2D] placeholder:text-[#94A3B8] focus:border-[#003082] focus:bg-white focus:outline-none dark:border-[#243248] dark:bg-[#0D1627] dark:text-white dark:focus:border-[#60A5FA]"
            />
            {gameSearch && (
              <button
                type="button"
                aria-label={lang === 'nl' ? 'Wis filter' : 'Clear filter'}
                onClick={() => setGameSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {filteredGames.map((g) => {
            const active = g.id === selectedMode;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedMode(g.id)}
                className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                    : 'border border-[#E2E7EE] bg-[#F8FAFC] text-[#334155] hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#1E293B] dark:bg-[#0D1627] dark:text-[#CBD5E1] dark:hover:border-[#60A5FA]'
                }`}
              >
                {getGameName(g, lang)}
              </button>
            );
          })}
          {filteredGames.length === 0 && (
            <span className="py-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Geen spellen gevonden.' : 'No games match your filter.'}
            </span>
          )}
        </div>
      </div>

      {/* Month Calendar Card */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-5 sm:p-6 dark:border-[#243248] dark:bg-[#111B2E]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold capitalize text-[#0F1B2D] dark:text-[#F1F5F9]">
                {monthLabel}
              </h2>
              <span className="rounded-md bg-[#EEF3FA] px-2 py-0.5 text-xs font-semibold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#93C5FD]">
                {selectedGameMeta ? getGameName(selectedGameMeta, lang) : t.miniDaily}
              </span>
              {selectedGameMeta && (
                <span className="hidden font-mono text-[11px] text-[#64748B] sm:inline dark:text-[#94A3B8]">
                  {getGameFormat(selectedGameMeta, lang)}
                </span>
              )}
              {selectedGameMeta && (
                <span
                  className={`hidden rounded-md px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${
                    selectedGameMeta.difficulty === 'easy'
                      ? 'bg-[#ECFDF5] text-[#047857] dark:bg-[#0D2A29] dark:text-[#6EE7B7]'
                      : selectedGameMeta.difficulty === 'challenging'
                        ? 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#2D2006] dark:text-[#FCD34D]'
                        : 'bg-[#EEF3FA] text-[#003082] dark:bg-[#162238] dark:text-[#93C5FD]'
                  }`}
                >
                  {getDifficultyLabel(selectedGameMeta.difficulty, lang)}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#526075] tabular-nums dark:text-[#94A3B8]">
                {monthStats.completedCount} / {monthStats.availableCount}{' '}
                {lang === 'nl' ? 'dagen voltooid' : 'days completed'} ({monthStats.pct}%)
              </span>
              <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-[#E2E8F0] sm:block dark:bg-[#1E293B]">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-300 dark:bg-[#14B8A6]"
                  style={{ width: `${monthStats.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isCurrentMonth && (
              <button
                type="button"
                data-testid="archive-today-btn"
                onClick={jumpToToday}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#003082]/30 bg-[#EEF3FA] px-3 text-xs font-semibold text-[#003082] transition-colors hover:bg-[#DCE7F6] dark:border-[#FFC917]/40 dark:bg-[#1B2C4A] dark:text-[#FFC917] dark:hover:bg-[#24395E]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Vandaag' : 'Today'}</span>
              </button>
            )}
            <button
              type="button"
              aria-label={lang === 'nl' ? 'Vorige maand' : 'Previous month'}
              onClick={() => shiftMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DCE6] text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#243248] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={isCurrentMonth}
              aria-label={lang === 'nl' ? 'Volgende maand' : 'Next month'}
              onClick={() => shiftMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DCE6] text-[#0F1B2D] hover:bg-[#F1F4F8] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#243248] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* True Mon–Sun Weekday Header Row */}
        <div
          data-testid="archive-weekday-headers"
          className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"
        >
          {weekdays.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Weekday-Aligned 7-Column Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
            <div key={`empty-${idx}`} aria-hidden="true" className="min-h-[68px]" />
          ))}

          {entries.map((entry) => {
            const dayNum = Number(entry.date.slice(8, 10));
            const isToday = entry.date === today;

            if (selectedMode === 'mini_daily') {
              const miniIds = generateMiniDailyGames(entry.date);
              const dayMap = dailyProgress[entry.date] ?? {};
              const doneCount = miniIds.filter((id) => dayMap[id]?.status === 'completed').length;
              const allDone = doneCount === miniIds.length;

              return (
                <button
                  key={entry.date}
                  type="button"
                  disabled={!entry.available}
                  onClick={() => onPlayArchiveMiniDaily(entry.date)}
                  className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border p-2 transition-colors ${
                    !entry.available
                      ? 'cursor-not-allowed border-[#EDF1F6] bg-[#F7F8FA] text-[#CBD5E1] dark:border-[#1B263B] dark:bg-[#0D1627] dark:text-[#334155]'
                      : allDone
                        ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F1B2D] hover:bg-[#D1FAE5] dark:border-[#0D9488]/70 dark:bg-[#0F2A2A] dark:text-[#F1F5F9] dark:hover:bg-[#133836]'
                        : isToday
                          ? 'border-[#003082] bg-[#EEF3FA] text-[#0F1B2D] hover:bg-[#DCE7F6] dark:border-[#FFC917] dark:bg-[#1B2C4A] dark:text-[#F1F5F9]'
                          : 'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:hover:border-[#FFC917]'
                  }`}
                >
                  <span className="font-mono text-sm font-bold tabular-nums sm:text-base">
                    {dayNum}
                  </span>
                  {entry.available && (
                    <span
                      className={`mt-1 inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        allDone
                          ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                          : doneCount > 0
                            ? 'text-[#003082] dark:text-[#FFC917]'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {allDone ? (
                        <>
                          <Check className="h-3 w-3" /> 5/5
                        </>
                      ) : doneCount > 0 ? (
                        `${doneCount}/5`
                      ) : isToday ? (
                        lang === 'nl' ? (
                          'Vandaag'
                        ) : (
                          'Today'
                        )
                      ) : (
                        t.play
                      )}
                    </span>
                  )}
                </button>
              );
            }

            const record = dailyProgress[entry.date]?.[selectedMode];
            const completed = record?.status === 'completed';

            return (
              <button
                key={entry.date}
                type="button"
                disabled={!entry.available}
                onClick={() => onPlayArchive(selectedMode, entry.date)}
                className={`flex min-h-[68px] flex-col items-center justify-center rounded-xl border p-2 transition-colors ${
                  !entry.available
                    ? 'cursor-not-allowed border-[#EDF1F6] bg-[#F7F8FA] text-[#CBD5E1] dark:border-[#1B263B] dark:bg-[#0D1627] dark:text-[#334155]'
                    : completed
                      ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F1B2D] hover:bg-[#D1FAE5] dark:border-[#0D9488]/70 dark:bg-[#0F2A2A] dark:text-[#F1F5F9] dark:hover:bg-[#133836]'
                      : isToday
                        ? 'border-[#003082] bg-[#EEF3FA] text-[#0F1B2D] hover:bg-[#DCE7F6] dark:border-[#FFC917] dark:bg-[#1B2C4A] dark:text-[#F1F5F9]'
                        : 'border-[#D4DCE6] bg-white text-[#0F1B2D] hover:border-[#003082] hover:bg-[#EEF3FA] dark:border-[#243248] dark:bg-[#162238] dark:text-[#F1F5F9] dark:hover:border-[#FFC917]'
                }`}
              >
                <span className="font-mono text-sm font-bold tabular-nums sm:text-base">
                  {dayNum}
                </span>
                {completed ? (
                  <span className="mt-1 inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[#0D9488] tabular-nums dark:text-[#2DD4BF]">
                    <Check className="h-3 w-3" />{' '}
                    {normalizeStoredGameScore(selectedMode, record.score, record.maxScore).score}
                  </span>
                ) : entry.available ? (
                  <span className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isToday ? (lang === 'nl' ? 'Vandaag' : 'Today') : t.play}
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
