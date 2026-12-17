import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Flag, Globe2, Landmark, Search, Shuffle, Trophy, X } from 'lucide-react';
import {
  GAMES_CATALOG,
  GAME_CATEGORIES,
  GAME_DIFFICULTIES,
  GameCategoryFilter,
  GameDifficulty,
  GameDifficultyFilter,
  GameId,
  Lang,
  UI_TEXT,
  getDifficultyLabel,
  getGameFormat,
  getGameName,
} from '../data/i18n';
import { RegionFilter } from '../engine/hubHelpers';
import { CONTINENT_LABELS, QUIZ_SCOPES, QuizScope } from '../data/worldQuizData';
import {
  TypingQuizMode,
  formatStopwatchShort,
  getBestRecordKey,
  loadTypingBests,
} from '../engine/typingQuizLogic';

interface PracticeViewProps {
  lang: Lang;
  bestScores?: Partial<Record<GameId, number>>;
  onLaunchPractice: (gameId: GameId, region: RegionFilter) => void;
  onLaunchTypingQuiz: (mode: TypingQuizMode, scope: QuizScope) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  lang,
  bestScores,
  onLaunchPractice,
  onLaunchTypingQuiz,
}) => {
  const t = UI_TEXT[lang];
  const [region, setRegion] = useState<RegionFilter>('World');
  const [category, setCategory] = useState<GameCategoryFilter>('all');
  const [difficulty, setDifficulty] = useState<GameDifficultyFilter>('all');
  const [search, setSearch] = useState('');
  const typingBests = useMemo(() => loadTypingBests(), []);

  const categoryPool = useMemo(() => {
    return category === 'all'
      ? GAMES_CATALOG
      : GAMES_CATALOG.filter((g) => g.category === category);
  }, [category]);

  const filteredGames = useMemo(() => {
    const byDiff =
      difficulty === 'all'
        ? categoryPool
        : categoryPool.filter((g) => g.difficulty === difficulty);
    const q = search.trim().toLowerCase();
    if (!q) return byDiff;
    return byDiff.filter((g) =>
      `${g.nameNl} ${g.nameEn} ${g.subtitleNl} ${g.subtitleEn} ${g.formatNl} ${g.formatEn}`
        .toLowerCase()
        .includes(q)
    );
  }, [categoryPool, difficulty, search]);

  const getDifficultyClasses = (level: GameDifficulty) => {
    switch (level) {
      case 'easy':
        return 'bg-[#ECFDF5] text-[#047857] dark:bg-[#0D2A29] dark:text-[#6EE7B7]';
      case 'challenging':
        return 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#2D2006] dark:text-[#FCD34D]';
      case 'medium':
      default:
        return 'bg-[#EEF3FA] text-[#003082] dark:bg-[#162238] dark:text-[#93C5FD]';
    }
  };

  const launchSurprisePractice = () => {
    const pool = filteredGames.length > 0 ? filteredGames : GAMES_CATALOG;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    const isNlOnly =
      pick.id === 'spoordle' ||
      pick.id === 'stationpinpointer' ||
      pick.id === 'nlwater' ||
      pick.id === 'nlprovinces';
    const resolved: RegionFilter = isNlOnly
      ? 'Netherlands'
      : pick.id === 'antipode'
        ? 'World'
        : region;
    onLaunchPractice(pick.id, resolved);
  };

  const regionLabel = (r: RegionFilter) => {
    if (r === 'Europe') return lang === 'nl' ? 'Europa' : 'Europe';
    if (r === 'Netherlands') return lang === 'nl' ? 'Nederland' : 'Netherlands';
    return lang === 'nl' ? 'Wereldwijd' : 'World';
  };

  const countriesWorldBest = typingBests[getBestRecordKey('countries', 'World')];
  const capitalsWorldBest = typingBests[getBestRecordKey('capitals', 'World')];
  const flagsWorldBest = typingBests[getBestRecordKey('flags', 'World')];

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E2E7EE] pb-6 sm:flex-row sm:items-end dark:border-[#243248]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B2D] dark:text-[#F1F5F9]">
            {t.practiceTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#526075] dark:text-[#94A3B8]">{t.practiceSubtitle}</p>
        </div>

        {/* Interactive Region Filter Segmented Control */}
        <div className="inline-flex self-start rounded-xl bg-[#E8EEF5] p-1 sm:self-auto dark:bg-[#162238]">
          {(['World', 'Europe'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                region === r
                  ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                  : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {regionLabel(r)}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Speed-Typing Drills: All 197 Countries, Capitals & Flags */}
      <section
        aria-label={
          lang === 'nl'
            ? 'Sneltype-oefening: Landen, Hoofdsteden & Vlaggen'
            : 'Speed-Typing Drills: Countries, Capitals & Flags'
        }
        className="mb-8"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
            {lang === 'nl'
              ? 'Sneltype-Oefening · Alle 197 Landen, Hoofdsteden & Vlaggen'
              : 'Speed-Typing Drills · All 197 Countries, Capitals & Flags'}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <Clock className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
            <span>
              {lang === 'nl'
                ? 'Met timer, filter per continent, NL & EN namen en uitdagingslink'
                : 'With stopwatch, continent filters, EN & NL answers & challenge link'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Card 1: All Countries of the World */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 transition-colors hover:border-[#003082] dark:border-[#243248] dark:bg-[#111B2E] dark:hover:border-[#FFC917]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FA] text-[#003082] dark:bg-[#1E3A5F] dark:text-[#FFC917]">
                    <Globe2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? 'Alle Landen Typen (197)' : 'Type All Countries (197)'}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl'
                        ? 'Typ alle landen wereldwijd of per continent tegen de klok'
                        : 'Type every country worldwide or by continent against the clock'}
                    </p>
                  </div>
                </div>
                {countriesWorldBest && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-1 font-mono text-[11px] font-bold text-[#047857] dark:bg-[#064E3B] dark:text-[#6EE7B7]">
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                    {countriesWorldBest.bestFound}/{countriesWorldBest.total} ·{' '}
                    {formatStopwatchShort(countriesWorldBest.bestElapsedMs)}
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {QUIZ_SCOPES.map((s) => (
                  <button
                    key={`c-${s}`}
                    type="button"
                    onClick={() => onLaunchTypingQuiz('countries', s)}
                    className="rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] hover:text-[#003082] dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#CBD5E1] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
                  >
                    {CONTINENT_LABELS[s][lang]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              data-testid="launch-typing-countries-btn"
              onClick={() => onLaunchTypingQuiz('countries', 'World')}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#003082] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002363] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#F59E0B]"
            >
              <span>
                {lang === 'nl' ? 'Start Alle Landen Quiz' : 'Start All Countries Quiz'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Card 2: All Capitals of the World */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 transition-colors hover:border-[#0D9488] dark:border-[#243248] dark:bg-[#111B2E] dark:hover:border-[#5EEAD4]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E] dark:bg-[#042F2E] dark:text-[#5EEAD4]">
                    <Landmark className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? 'Alle Hoofdsteden Typen (197)' : 'Type All Capitals (197)'}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl'
                        ? 'Typ hoofdsteden in vrije volgorde of per land — NL & EN'
                        : 'Type world capitals in any order or country-by-country — EN & NL'}
                    </p>
                  </div>
                </div>
                {capitalsWorldBest && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-1 font-mono text-[11px] font-bold text-[#047857] dark:bg-[#064E3B] dark:text-[#6EE7B7]">
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                    {capitalsWorldBest.bestFound}/{capitalsWorldBest.total} ·{' '}
                    {formatStopwatchShort(capitalsWorldBest.bestElapsedMs)}
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {QUIZ_SCOPES.map((s) => (
                  <button
                    key={`cap-${s}`}
                    type="button"
                    onClick={() => onLaunchTypingQuiz('capitals', s)}
                    className="rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#0D9488] hover:bg-[#F0FDFA] hover:text-[#0F766E] dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#CBD5E1] dark:hover:border-[#5EEAD4] dark:hover:text-[#5EEAD4]"
                  >
                    {CONTINENT_LABELS[s][lang]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              data-testid="launch-typing-capitals-btn"
              onClick={() => onLaunchTypingQuiz('capitals', 'World')}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E]"
            >
              <span>
                {lang === 'nl' ? 'Start Alle Hoofdsteden Quiz' : 'Start All Capitals Quiz'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Card 3: All 197 Flags of the World */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 transition-colors hover:border-[#D97706] dark:border-[#243248] dark:bg-[#111B2E] dark:hover:border-[#FFC917]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309] dark:bg-[#451A03]/70 dark:text-[#FFC917]">
                    <Flag className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
                      {lang === 'nl' ? 'Alle Vlaggen (197)' : 'All Flags (197)'}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'nl'
                        ? 'Herken alle 197 vlaggen per kaart of via de vlaggenmuur'
                        : 'Identify all 197 national flags by card sprint or full flag wall'}
                    </p>
                  </div>
                </div>
                {flagsWorldBest && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-1 font-mono text-[11px] font-bold text-[#047857] dark:bg-[#064E3B] dark:text-[#6EE7B7]">
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                    {flagsWorldBest.bestFound}/{flagsWorldBest.total} ·{' '}
                    {formatStopwatchShort(flagsWorldBest.bestElapsedMs)}
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {QUIZ_SCOPES.map((s) => (
                  <button
                    key={`flg-${s}`}
                    type="button"
                    onClick={() => onLaunchTypingQuiz('flags', s)}
                    className="rounded-lg border border-[#D4DCE6] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309] dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#CBD5E1] dark:hover:border-[#FFC917] dark:hover:text-[#FFC917]"
                  >
                    {CONTINENT_LABELS[s][lang]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              data-testid="launch-typing-flags-btn"
              onClick={() => onLaunchTypingQuiz('flags', 'World')}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#F59E0B]"
            >
              <span>
                {lang === 'nl' ? 'Start Alle Vlaggen Quiz' : 'Start All Flags Quiz'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Category Filter + Search + Surprise Me Bar for the 20 Practice Games */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
          {lang === 'nl'
            ? `Alle ${GAMES_CATALOG.length} Oefenspellen`
            : `All ${GAMES_CATALOG.length} Practice Games`}
        </h2>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="practice-game-search"
              placeholder={lang === 'nl' ? 'Zoek een spel…' : 'Search a game…'}
              aria-label={lang === 'nl' ? 'Zoek oefenspellen' : 'Search practice games'}
              className="h-9 w-full rounded-lg border border-[#D4DCE6] bg-white pl-8 pr-8 text-xs text-[#0F1B2D] placeholder:text-[#94A3B8] focus:border-[#003082] focus:outline-none dark:border-[#243248] dark:bg-[#111B2E] dark:text-white dark:focus:border-[#60A5FA]"
            />
            {search && (
              <button
                type="button"
                aria-label={lang === 'nl' ? 'Wis zoekterm' : 'Clear search'}
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#64748B] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            data-testid="practice-surprise-btn"
            onClick={launchSurprisePractice}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#003082] transition-colors hover:border-[#003082] hover:bg-[#EEF3FA] whitespace-nowrap dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#FFC917] dark:hover:border-[#FFC917] dark:hover:bg-[#162238]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Verras me' : 'Surprise me'}</span>
          </button>
        </div>
      </div>

      <div
        data-testid="practice-category-filters"
        className="mb-2.5 flex flex-wrap items-center gap-2"
      >
        {GAME_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const count =
            cat.id === 'all'
              ? GAMES_CATALOG.length
              : GAMES_CATALOG.filter((g) => g.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                  : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1] dark:hover:bg-[#162238]'
              }`}
            >
              <span>{lang === 'nl' ? cat.labelNl : cat.labelEn}</span>
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'opacity-80' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div
        data-testid="practice-difficulty-filters"
        className="mb-6 flex flex-wrap items-center gap-1.5"
      >
        <span className="mr-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'nl' ? 'Niveau:' : 'Level:'}
        </span>
        {GAME_DIFFICULTIES.map((diff) => {
          const active = difficulty === diff.id;
          const count =
            diff.id === 'all'
              ? categoryPool.length
              : categoryPool.filter((g) => g.difficulty === diff.id).length;
          return (
            <button
              key={diff.id}
              type="button"
              aria-pressed={active}
              onClick={() => setDifficulty(diff.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#0F1B2D] bg-[#0F1B2D] text-white dark:border-[#E2E8F0] dark:bg-[#E2E8F0] dark:text-[#0F1B2D]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#526075] hover:border-[#003082] hover:text-[#003082] dark:border-[#1E293B] dark:bg-[#0D1627] dark:text-[#94A3B8]'
              }`}
            >
              <span>{lang === 'nl' ? diff.labelNl : diff.labelEn}</span>
              <span className="font-mono text-[10px] tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {filteredGames.length === 0 ? (
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-8 text-center dark:border-[#243248] dark:bg-[#111B2E]">
          <p className="font-display text-base font-bold text-[#0F1B2D] dark:text-white">
            {search
              ? lang === 'nl'
                ? `Geen spellen gevonden voor "${search}"`
                : `No games found for "${search}"`
              : lang === 'nl'
                ? 'Geen spellen in deze combinatie van categorie en niveau'
                : 'No games match this category and level filter'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setDifficulty('all');
            }}
            className="mt-3 inline-flex h-9 items-center rounded-lg bg-[#003082] px-4 text-xs font-semibold text-white hover:bg-[#002366] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
          >
            {lang === 'nl' ? 'Toon alle 20 spellen' : 'Show all 20 games'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredGames.map((g) => {
            const isNlRail =
              g.id === 'spoordle' ||
              g.id === 'stationpinpointer' ||
              g.id === 'nlwater' ||
              g.id === 'nlprovinces';
            const isGlobalOnly = g.id === 'antipode';
            const resolvedRegion: RegionFilter = isNlRail
              ? 'Netherlands'
              : isGlobalOnly
                ? 'World'
                : region;
            const ptsUnit = lang === 'nl' ? 'pt' : 'pts';
            const best = bestScores?.[g.id];
            return (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-[#D4DCE6] bg-white p-5 transition-colors hover:border-[#003082] dark:border-[#243248] dark:bg-[#111B2E] dark:hover:border-[#FFC917]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="font-mono text-[11px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                      {getGameFormat(g, lang)}
                    </p>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${getDifficultyClasses(g.difficulty)}`}
                    >
                      {getDifficultyLabel(g.difficulty, lang)}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {getGameName(g, lang)}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#526075] dark:text-[#94A3B8]">
                    {lang === 'nl' ? g.subtitleNl : g.subtitleEn}
                  </p>
                  <p className="mt-2.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isNlRail
                      ? lang === 'nl'
                        ? 'Nederland'
                        : 'Netherlands'
                      : isGlobalOnly
                        ? lang === 'nl'
                          ? 'Wereldwijd · 3D'
                          : 'World · 3D'
                        : regionLabel(region)}
                    {typeof best === 'number' && (
                      <span className="font-mono font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                        {' '}
                        · {lang === 'nl' ? 'Beste' : 'Best'} {best.toLocaleString('nl-NL')} {ptsUnit}
                      </span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchPractice(g.id, resolvedRegion)}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#EEF3FA] px-4 text-sm font-semibold text-[#003082] transition-colors hover:bg-[#003082] hover:text-white dark:bg-[#162238] dark:text-[#FFC917] dark:hover:bg-[#FFC917] dark:hover:text-[#0F1B2D]"
                >
                  <span>{lang === 'nl' ? 'Start Oefenronde' : 'Start Practice'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
