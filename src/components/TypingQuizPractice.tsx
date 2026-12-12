import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Flag,
  Globe2,
  Landmark,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SkipForward,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Continent } from '../data/countries';
import { Lang } from '../data/i18n';
import {
  CONTINENT_LABELS,
  QUIZ_SCOPES,
  QuizScope,
  WORLD_QUIZ_COUNTRIES,
  WorldQuizCountry,
} from '../data/worldQuizData';
import {
  TypingQuizBestRecord,
  TypingQuizChallenge,
  TypingQuizMode,
  buildTypingChallengeUrl,
  buildTypingShareText,
  findTypingMatch,
  formatStopwatch,
  formatStopwatchShort,
  getBestRecordKey,
  getCountriesForScope,
  loadTypingBests,
  matchesSpecificCountry,
  saveTypingBestIfImproved,
} from '../engine/typingQuizLogic';
import { getMainlandSilhouetteFeature, getWorldFeatures } from '../utils/worldGeo';
import { SvgBounds, boundsFromPoints } from '../utils/mapViewport';
import { ZoomableSvgMap } from './ZoomableSvgMap';
import { SvgFlag } from './SvgFlag';
import { playSuccess, playTick } from '../utils/sound';
import { downloadOrShareScoreCardPng } from '../utils/scoreCardPng';
import { recordCountryMastery } from '../utils/passportStorage';

interface TypingQuizPracticeProps {
  lang: Lang;
  colorblind: boolean;
  soundEnabled: boolean;
  playerName: string;
  initialMode: TypingQuizMode;
  initialScope?: QuizScope;
  incomingChallenge?: TypingQuizChallenge | null;
  onModeChange?: (mode: TypingQuizMode) => void;
  onBack: () => void;
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 480;

const CONTINENT_ORDER: readonly Continent[] = [
  'Europe',
  'Asia',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

const SCOPE_PROJECTION_CONFIG: Record<
  QuizScope,
  { center: [number, number]; scale: number; translate: [number, number] }
> = {
  World: { center: [10, 12], scale: 175, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 12] },
  Europe: { center: [16, 54], scale: 620, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 15] },
  Asia: { center: [90, 32], scale: 340, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 10] },
  Africa: { center: [20, 2], scale: 365, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
  'North America': { center: [-96, 38], scale: 360, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2 + 10] },
  'South America': { center: [-60, -22], scale: 420, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
  Oceania: { center: [152, -20], scale: 420, translate: [MAP_WIDTH / 2, MAP_HEIGHT / 2] },
};

export const TypingQuizPractice: React.FC<TypingQuizPracticeProps> = ({
  lang,
  colorblind,
  soundEnabled,
  playerName,
  initialMode,
  initialScope,
  incomingChallenge,
  onModeChange,
  onBack,
}) => {
  const [mode, setMode] = useState<TypingQuizMode>(incomingChallenge?.mode ?? initialMode);
  const [scope, setScope] = useState<QuizScope>(incomingChallenge?.scope ?? initialScope ?? 'World');
  const [capitalsOrder, setCapitalsOrder] = useState<'free' | 'prompt'>('free');
  const [flagsLayout, setFlagsLayout] = useState<'card' | 'wall'>('card');
  const [inputValue, setInputValue] = useState('');
  const [foundIsos, setFoundIsos] = useState<string[]>([]);
  const [lastMatch, setLastMatch] = useState<WorldQuizCountry | null>(null);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [bests, setBests] = useState<Record<string, TypingQuizBestRecord>>(() => loadTypingBests());
  const [isNewBest, setIsNewBest] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [promptCursor, setPromptCursor] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const lastTickRef = useRef<number | null>(null);
  const savedFinalRef = useRef(false);

  // Sync if parent navigates between /landen-quiz and /hoofdsteden-quiz
  useEffect(() => {
    if (incomingChallenge) {
      setMode(incomingChallenge.mode);
      setScope(incomingChallenge.scope);
    } else {
      setMode(initialMode);
    }
  }, [initialMode, incomingChallenge]);

  const pool = useMemo(() => {
    const list = getCountriesForScope(scope);
    return [...list].sort((a, b) => {
      const nameA = lang === 'nl' ? a.nameNl : a.nameEn;
      const nameB = lang === 'nl' ? b.nameNl : b.nameEn;
      return nameA.localeCompare(nameB, lang === 'nl' ? 'nl' : 'en');
    });
  }, [scope, lang]);

  const foundSet = useMemo(() => new Set(foundIsos), [foundIsos]);
  const totalCount = pool.length;
  const foundCount = foundIsos.length;
  const completedAll = totalCount > 0 && foundCount >= totalCount;
  const finished = completedAll || gaveUp;

  const remainingPool = useMemo(
    () => pool.filter((c) => !foundSet.has(c.iso2)),
    [pool, foundSet]
  );

  const activePromptCountry = useMemo(() => {
    if (remainingPool.length === 0) return null;
    if (mode === 'capitals' && capitalsOrder === 'prompt') {
      return remainingPool[promptCursor % remainingPool.length];
    }
    if (mode === 'flags' && flagsLayout === 'card') {
      return remainingPool[promptCursor % remainingPool.length];
    }
    return null;
  }, [mode, capitalsOrder, flagsLayout, remainingPool, promptCursor]);

  const resetRun = useCallback(() => {
    setInputValue('');
    setFoundIsos([]);
    setLastMatch(null);
    setStarted(false);
    setPaused(false);
    setGaveUp(false);
    setElapsedMs(0);
    setIsNewBest(false);
    setCopiedLink(false);
    setCopiedText(false);
    setPromptCursor(0);
    lastTickRef.current = null;
    savedFinalRef.current = false;
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  // Reset run whenever mode or scope changes
  useEffect(() => {
    resetRun();
  }, [mode, scope, resetRun]);

  // Smooth stopwatch timer
  useEffect(() => {
    if (!started || paused || finished) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const prev = lastTickRef.current ?? now;
      lastTickRef.current = now;
      setElapsedMs((e) => e + (now - prev));
    }, 100);
    return () => window.clearInterval(id);
  }, [started, paused, finished]);

  // Save personal best once finished
  useEffect(() => {
    if (!finished || savedFinalRef.current || foundCount === 0) return;
    savedFinalRef.current = true;
    const { isNewBest: improved } = saveTypingBestIfImproved(
      mode,
      scope,
      foundCount,
      totalCount,
      elapsedMs
    );
    setIsNewBest(improved);
    setBests(loadTypingBests());
  }, [finished, foundCount, totalCount, elapsedMs, mode, scope]);

  const handleModeSwitch = (nextMode: TypingQuizMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    onModeChange?.(nextMode);
  };

  const handleInputChange = (val: string) => {
    if (finished || paused) return;
    if (!started && val.trim().length > 0) {
      setStarted(true);
    }
    setInputValue(val);

    let matched: WorldQuizCountry | null = null;
    if (
      ((mode === 'capitals' && capitalsOrder === 'prompt') ||
        (mode === 'flags' && flagsLayout === 'card')) &&
      activePromptCountry
    ) {
      if (matchesSpecificCountry(val, activePromptCountry, mode)) {
        matched = activePromptCountry;
      }
    } else {
      matched = findTypingMatch(val, pool, foundSet, mode);
    }

    if (matched) {
      setFoundIsos((prev) => (prev.includes(matched!.iso2) ? prev : [...prev, matched!.iso2]));
      setLastMatch(matched);
      setInputValue('');
      playSuccess(soundEnabled);
      recordCountryMastery(matched.iso2, `typing:${mode}`);
    }
  };

  const handleSkipPrompt = () => {
    if (remainingPool.length <= 1) return;
    playTick(soundEnabled);
    setPromptCursor((c) => (c + 1) % remainingPool.length);
    setInputValue('');
    inputRef.current?.focus();
  };

  const handleGiveUp = () => {
    if (finished) return;
    setGaveUp(true);
    setPaused(false);
    setInputValue('');
  };

  // Map projection & precomputed 50m SVG paths (prevents recomputing 240+ polygons per zoom/pan frame)
  const worldFeatures = useMemo(() => getWorldFeatures(), []);

  const poolByNumeric = useMemo(() => {
    const map = new Map<string, WorldQuizCountry>();
    for (const c of pool) {
      map.set(c.isoNumeric.padStart(3, '0'), c);
    }
    return map;
  }, [pool]);

  const microstatesInPool = useMemo(
    () => pool.filter((c) => c.microstate),
    [pool]
  );

  const { projection, pathGen, renderedPaths, renderedMicrostates } = useMemo(() => {
    const cfg = SCOPE_PROJECTION_CONFIG[scope];
    const proj = geoNaturalEarth1()
      .center(cfg.center)
      .scale(cfg.scale)
      .translate(cfg.translate);
    const pg = geoPath(proj);

    const paths = worldFeatures
      .map((feat) => {
        const d = pg(feat);
        if (!d) return null;
        return {
          featureKey: feat.featureKey,
          isoNumeric: feat.isoNumeric,
          d,
        };
      })
      .filter((item): item is { featureKey: string; isoNumeric: string; d: string } => item !== null);

    const microstates = microstatesInPool
      .map((c) => {
        const pt = proj([c.lon, c.lat]);
        if (!pt) return null;
        return { country: c, x: pt[0], y: pt[1] };
      })
      .filter((m): m is { country: WorldQuizCountry; x: number; y: number } => m !== null);

    return {
      projection: proj,
      pathGen: pg,
      renderedPaths: paths,
      renderedMicrostates: microstates,
    };
  }, [worldFeatures, scope, microstatesInPool]);

  const activePromptBounds = useMemo<SvgBounds | null>(() => {
    if (!activePromptCountry || finished) return null;
    const feat = worldFeatures.find(
      (f) => f.isoNumeric === activePromptCountry.isoNumeric.padStart(3, '0')
    );
    if (feat) {
      const mainland = getMainlandSilhouetteFeature(feat, activePromptCountry.iso2);
      const [[x0, y0], [x1, y1]] = pathGen.bounds(mainland);
      if (
        Number.isFinite(x0) &&
        Number.isFinite(y0) &&
        Number.isFinite(x1) &&
        Number.isFinite(y1)
      ) {
        return {
          minX: Math.max(0, Math.min(MAP_WIDTH, x0)),
          minY: Math.max(0, Math.min(MAP_HEIGHT, y0)),
          maxX: Math.max(0, Math.min(MAP_WIDTH, x1)),
          maxY: Math.max(0, Math.min(MAP_HEIGHT, y1)),
        };
      }
    }
    return boundsFromPoints([projection([activePromptCountry.lon, activePromptCountry.lat])], 16);
  }, [activePromptCountry, finished, worldFeatures, pathGen, projection]);

  // Grouped checklist by continent
  const groupedChecklist = useMemo(() => {
    const continents = scope === 'World' ? CONTINENT_ORDER : [scope];
    return continents
      .map((cont) => ({
        continent: cont,
        items: pool.filter((c) => c.continent === cont),
      }))
      .filter((g) => g.items.length > 0);
  }, [pool, scope]);

  // Challenge payload & share helpers
  const myChallengePayload: TypingQuizChallenge = useMemo(
    () => ({
      v: 1,
      mode,
      scope,
      challengerName: playerName || 'Explorer',
      found: foundCount,
      total: totalCount,
      elapsedMs: Math.round(elapsedMs),
      completed: completedAll,
    }),
    [mode, scope, playerName, foundCount, totalCount, elapsedMs, completedAll]
  );

  const shareUrl = useMemo(
    () => buildTypingChallengeUrl(myChallengePayload),
    [myChallengePayload]
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleCopyShareText = async () => {
    const text = buildTypingShareText(myChallengePayload, lang, shareUrl);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2200);
  };

  const handleSavePng = () => {
    const scopeName = CONTINENT_LABELS[scope][lang];
    const pct = Math.round((foundCount / Math.max(1, totalCount)) * 100);
    const title =
      mode === 'countries'
        ? lang === 'nl'
          ? `Alle Landen (${scopeName})`
          : `All Countries (${scopeName})`
        : mode === 'capitals'
          ? lang === 'nl'
            ? `Alle Hoofdsteden (${scopeName})`
            : `All Capitals (${scopeName})`
          : lang === 'nl'
            ? `Alle Vlaggen (${scopeName})`
            : `All Flags (${scopeName})`;

    const rows = groupedChecklist.slice(0, 6).map((g) => {
      const done = g.items.filter((i) => foundSet.has(i.iso2)).length;
      const icon = done === g.items.length ? '🟩' : done > 0 ? '🟨' : '⬜';
      return `${icon} ${CONTINENT_LABELS[g.continent][lang]}: ${done}/${g.items.length}`;
    });

    void downloadOrShareScoreCardPng(
      {
        title,
        subtitle: `${lang === 'nl' ? 'Tijd' : 'Time'}: ${formatStopwatch(elapsedMs)} · ${pct}%`,
        headline: completedAll
          ? lang === 'nl'
            ? '100% Voltooid!'
            : '100% Complete!'
          : `${foundCount}/${totalCount}`,
        score: foundCount,
        maxScore: totalCount,
        rows,
        accentColor: '#0D9488',
        lang,
      },
      `dailyglobe-${mode}-${scope.toLowerCase().replace(/\s+/g, '-')}.png`
    );
  };

  const scopeMatchesChallenge =
    incomingChallenge &&
    incomingChallenge.mode === mode &&
    incomingChallenge.scope === scope;

  const beatChallenge =
    scopeMatchesChallenge &&
    finished &&
    (foundCount > incomingChallenge.found ||
      (foundCount === incomingChallenge.found && elapsedMs < incomingChallenge.elapsedMs));

  const foundFill = colorblind ? '#0072B2' : '#0D9488';
  const missedFill = colorblind ? '#D55E00' : '#DC2626';
  const targetFill = '#FFC917';
  const currentBest = bests[getBestRecordKey(mode, scope)];
  const pct = totalCount > 0 ? Math.round((foundCount / totalCount) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-[1140px] px-4 pb-16 pt-6 sm:px-6">
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E7EE] pb-4 dark:border-[#243248]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4DCE6] bg-white px-3.5 text-sm font-medium text-[#0F1B2D] transition-colors hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#E2E8F0] dark:hover:bg-[#162238]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {lang === 'nl' ? 'Terug naar Oefenen' : 'Back to Practice'}
            </span>
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F1B2D] sm:text-2xl dark:text-[#F1F5F9]">
              {mode === 'countries'
                ? lang === 'nl'
                  ? 'Alle Landen Typen'
                  : 'Type All Countries'
                : mode === 'capitals'
                  ? lang === 'nl'
                    ? 'Alle Hoofdsteden Typen'
                    : 'Type All Capitals'
                  : lang === 'nl'
                    ? 'Alle 197 Vlaggen Herkennen'
                    : 'Name All 197 Flags'}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl'
                ? 'Accepteert zowel Nederlandse als Engelse namen · Directe timer & uitdagingslink'
                : 'Accepts both English and Dutch names · Live stopwatch & challenge links'}
            </p>
          </div>
        </div>

        {/* Mode Switcher: Countries vs Capitals vs Flags */}
        <div
          role="tablist"
          aria-label={lang === 'nl' ? 'Quizmodus' : 'Quiz mode'}
          className="inline-flex flex-wrap rounded-xl bg-[#E8EEF5] p-1 dark:bg-[#162238]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'countries'}
            data-testid="typing-mode-countries"
            onClick={() => handleModeSwitch('countries')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              mode === 'countries'
                ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Landen' : 'Countries'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'capitals'}
            data-testid="typing-mode-capitals"
            onClick={() => handleModeSwitch('capitals')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              mode === 'capitals'
                ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Hoofdsteden' : 'Capitals'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'flags'}
            data-testid="typing-mode-flags"
            onClick={() => handleModeSwitch('flags')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              mode === 'flags'
                ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                : 'text-[#526075] hover:text-[#0F1B2D] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Vlaggen (197)' : 'Flags (197)'}</span>
          </button>
        </div>
      </div>

      {/* Incoming Friend Challenge Banner */}
      {scopeMatchesChallenge && incomingChallenge && (
        <div
          data-testid="typing-challenge-banner"
          className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
            finished
              ? beatChallenge
                ? 'border-[#0D9488] bg-[#F0FDFA] dark:border-[#14B8A6] dark:bg-[#042F2E]/50'
                : 'border-[#F59E0B] bg-[#FFFBEB] dark:border-[#D97706] dark:bg-[#451A03]/40'
              : 'border-[#003082]/30 bg-[#EEF3FA] dark:border-[#3B82F6]/40 dark:bg-[#162238]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#003082] text-[#FFC917]">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#003082] dark:text-[#FFC917]">
                {finished
                  ? beatChallenge
                    ? lang === 'nl'
                      ? 'Uitdaging Verslagen!'
                      : 'Challenge Beaten!'
                    : lang === 'nl'
                      ? 'Uitdaging Afgerond'
                      : 'Challenge Completed'
                  : lang === 'nl'
                    ? `Vriendenuitdaging van ${incomingChallenge.challengerName}`
                    : `Friend Challenge from ${incomingChallenge.challengerName}`}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#0F1B2D] dark:text-[#E2E8F0]">
                {lang === 'nl'
                  ? `Doel om te verslaan: ${incomingChallenge.found}/${incomingChallenge.total} in ${formatStopwatchShort(incomingChallenge.elapsedMs)}`
                  : `Target to beat: ${incomingChallenge.found}/${incomingChallenge.total} in ${formatStopwatchShort(incomingChallenge.elapsedMs)}`}
              </p>
            </div>
          </div>
          {finished && (
            <div className="font-mono text-sm font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
              {lang === 'nl' ? 'Jij:' : 'You:'} {foundCount}/{totalCount} · {formatStopwatchShort(elapsedMs)}
            </div>
          )}
        </div>
      )}

      {/* Continent / Scope Selector */}
      <div
        data-testid="typing-scope-selector"
        className="mb-5 flex flex-wrap items-center gap-2"
      >
        {QUIZ_SCOPES.map((s) => {
          const active = scope === s;
          const count =
            s === 'World'
              ? WORLD_QUIZ_COUNTRIES.length
              : WORLD_QUIZ_COUNTRIES.filter((c) => c.continent === s).length;
          const best = bests[getBestRecordKey(mode, s)];
          return (
            <button
              key={s}
              type="button"
              data-testid={`scope-btn-${s.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setScope(s)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#003082] text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]'
                  : 'border border-[#D4DCE6] bg-white text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#CBD5E1] dark:hover:bg-[#162238]'
              }`}
            >
              <span>{CONTINENT_LABELS[s][lang]}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  active
                    ? 'bg-white/20 text-white dark:bg-[#0F1B2D]/15 dark:text-[#0F1B2D]'
                    : 'bg-[#EEF3FA] text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                }`}
              >
                {count}
              </span>
              {best?.completed && (
                <Trophy
                  className={`h-3 w-3 ${active ? 'text-[#FFC917] dark:text-[#003082]' : 'text-[#D97706]'}`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Sticky Typing Input + Timer + Controls */}
      <div className="sticky top-[68px] z-20 mb-5 rounded-2xl border border-[#D4DCE6] bg-white/95 p-4 shadow-xs backdrop-blur-sm dark:border-[#243248] dark:bg-[#111B2E]/95">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Typing Input Area */}
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            {mode === 'capitals' && capitalsOrder === 'prompt' && activePromptCountry && !finished && (
              <div
                data-testid="capitals-prompt-card"
                className="flex shrink-0 items-center gap-2 rounded-xl border border-[#FFC917] bg-[#FFFBEB] px-3.5 py-2 dark:border-[#D97706] dark:bg-[#451A03]/40"
              >
                <span className="text-xs font-medium text-[#92400E] dark:text-[#FCD34D]">
                  {lang === 'nl' ? 'Hoofdstad van:' : 'Capital of:'}
                </span>
                <strong className="text-sm font-bold text-[#0F1B2D] dark:text-white">
                  {lang === 'nl' ? activePromptCountry.nameNl : activePromptCountry.nameEn}
                </strong>
                <button
                  type="button"
                  onClick={handleSkipPrompt}
                  title={lang === 'nl' ? 'Sla over' : 'Skip'}
                  className="ml-1 inline-flex h-7 items-center gap-1 rounded-md border border-[#F59E0B]/40 bg-white px-2 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] dark:bg-[#1E293B] dark:text-[#FCD34D]"
                >
                  <SkipForward className="h-3 w-3" aria-hidden="true" />
                  <span>{lang === 'nl' ? 'Sla over' : 'Skip'}</span>
                </button>
              </div>
            )}

            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                data-testid="typing-quiz-input"
                value={inputValue}
                disabled={finished || paused}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder={
                  finished
                    ? lang === 'nl'
                      ? 'Ronde afgerond — klik Opnieuw om nog eens te oefenen'
                      : 'Run finished — click Restart to practice again'
                    : paused
                      ? lang === 'nl'
                        ? 'Gepauzeerd — klik Hervat om verder te typen'
                        : 'Paused — click Resume to continue typing'
                      : mode === 'countries'
                        ? lang === 'nl'
                          ? `Typ een land in ${CONTINENT_LABELS[scope].nl} (NL of EN)…`
                          : `Type any country in ${CONTINENT_LABELS[scope].en} (EN or NL)…`
                        : mode === 'flags'
                          ? flagsLayout === 'card'
                            ? lang === 'nl'
                              ? 'Typ het land van deze vlag (NL of EN)…'
                              : 'Type the country for this flag (EN or NL)…'
                            : lang === 'nl'
                              ? `Typ een land uit de vlaggenmuur (${CONTINENT_LABELS[scope].nl})…`
                              : `Type any country shown on the flag wall (${CONTINENT_LABELS[scope].en})…`
                          : capitalsOrder === 'prompt'
                            ? lang === 'nl'
                              ? 'Typ de hoofdstad van het gemarkeerde land…'
                              : 'Type the capital of the highlighted country…'
                            : lang === 'nl'
                              ? `Typ een hoofdstad in ${CONTINENT_LABELS[scope].nl} (NL of EN)…`
                              : `Type any capital in ${CONTINENT_LABELS[scope].en} (EN or NL)…`
                }
                className={`h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pl-4 text-base font-medium text-[#0F1B2D] placeholder:text-[#94A3B8] focus:border-[#003082] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#334155] dark:bg-[#0B1220] dark:text-[#F1F5F9] dark:focus:border-[#FFC917] ${
                  lastMatch && !finished ? 'pr-4 sm:pr-44' : 'pr-4'
                }`}
              />
              {lastMatch && !finished && (
                <span
                  data-testid="typing-last-match"
                  className="pointer-events-none absolute right-2.5 top-1/2 hidden max-w-[168px] -translate-y-1/2 items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-1 text-xs font-semibold text-[#047857] sm:inline-flex dark:bg-[#064E3B] dark:text-[#6EE7B7]"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {mode === 'capitals'
                      ? `${lang === 'nl' ? lastMatch.capitalNl : lastMatch.capitalEn} (${lang === 'nl' ? lastMatch.nameNl : lastMatch.nameEn})`
                      : lang === 'nl'
                        ? lastMatch.nameNl
                        : lastMatch.nameEn}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Live Telemetry & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === 'capitals' && (
              <div className="inline-flex rounded-lg bg-[#EEF3FA] p-0.5 dark:bg-[#162238]">
                <button
                  type="button"
                  onClick={() => setCapitalsOrder('free')}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    capitalsOrder === 'free'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {lang === 'nl' ? 'Vrije volgorde' : 'Any Order'}
                </button>
                <button
                  type="button"
                  onClick={() => setCapitalsOrder('prompt')}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    capitalsOrder === 'prompt'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {lang === 'nl' ? 'Per land' : 'One by One'}
                </button>
              </div>
            )}

            {mode === 'flags' && (
              <div className="inline-flex rounded-lg bg-[#EEF3FA] p-0.5 dark:bg-[#162238]">
                <button
                  type="button"
                  data-testid="flags-layout-card"
                  onClick={() => setFlagsLayout('card')}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    flagsLayout === 'card'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {lang === 'nl' ? 'Vlagkaart' : 'Flag Card'}
                </button>
                <button
                  type="button"
                  data-testid="flags-layout-wall"
                  onClick={() => setFlagsLayout('wall')}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    flagsLayout === 'wall'
                      ? 'bg-white text-[#003082] shadow-xs dark:bg-[#003082] dark:text-[#FFC917]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {lang === 'nl' ? 'Vlaggenmuur' : 'Flag Wall'}
                </button>
              </div>
            )}

            {/* Progress */}
            <div
              data-testid="typing-progress-counter"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E7EE] bg-[#F8FAFC] px-3 font-mono text-sm font-bold text-[#003082] tabular-nums dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#93C5FD]"
            >
              <span>
                {foundCount}/{totalCount}
              </span>
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                ({pct}%)
              </span>
            </div>

            {/* Stopwatch */}
            <div
              data-testid="typing-stopwatch"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E7EE] bg-[#F8FAFC] px-3 font-mono text-sm font-bold text-[#0F1B2D] tabular-nums dark:border-[#243248] dark:bg-[#0B1220] dark:text-[#F1F5F9]"
            >
              <Clock className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              <span>{formatStopwatch(elapsedMs)}</span>
            </div>

            {/* Pause / Resume */}
            {started && !finished && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#162238] dark:text-[#E2E8F0]"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>
                  {paused
                    ? lang === 'nl'
                      ? 'Hervat'
                      : 'Resume'
                    : lang === 'nl'
                      ? 'Pauze'
                      : 'Pause'}
                </span>
              </button>
            )}

            {/* Give Up */}
            {!finished && (
              <button
                type="button"
                data-testid="typing-giveup-btn"
                onClick={handleGiveUp}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Geef op' : 'Give Up'}</span>
              </button>
            )}

            {/* Restart */}
            <button
              type="button"
              data-testid="typing-restart-btn"
              onClick={resetRun}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-3 text-xs font-semibold text-[#334155] hover:bg-[#F1F4F8] dark:border-[#243248] dark:bg-[#162238] dark:text-[#CBD5E1]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Opnieuw' : 'Restart'}</span>
            </button>
          </div>
        </div>

        {/* Slim progress bar + Personal Best readout */}
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all duration-300 dark:bg-[#14B8A6]"
              style={{ width: `${pct}%` }}
            />
          </div>
          {currentBest && (
            <span className="shrink-0 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'nl' ? 'Persoonlijk record:' : 'Personal best:'}{' '}
              <strong className="font-mono text-[#0F1B2D] dark:text-[#F1F5F9]">
                {currentBest.bestFound}/{currentBest.total}
              </strong>{' '}
              ({formatStopwatchShort(currentBest.bestElapsedMs)})
            </span>
          )}
        </div>
      </div>

      {/* Completion / Give-Up Summary & Challenge Share Card */}
      {finished && (
        <section
          data-testid="typing-result-panel"
          className="mb-6 rounded-2xl border border-[#003082]/25 bg-white p-5 shadow-xs dark:border-[#3B82F6]/30 dark:bg-[#111B2E]"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF3FA] px-2.5 py-1 text-xs font-bold text-[#003082] dark:bg-[#1E3A5F] dark:text-[#FFC917]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {completedAll
                      ? lang === 'nl'
                        ? 'Alle antwoorden gevonden!'
                        : 'All answers found!'
                      : lang === 'nl'
                        ? 'Oefenronde afgerond'
                        : 'Practice run finished'}
                  </span>
                </span>
                {isNewBest && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857] dark:bg-[#064E3B] dark:text-[#6EE7B7]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'nl' ? 'Nieuw persoonlijk record!' : 'New personal best!'}</span>
                  </span>
                )}
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#0F1B2D] dark:text-white">
                {foundCount} / {totalCount} ({pct}%){' '}
                <span className="font-mono text-lg font-semibold text-[#0D9488] dark:text-[#5EEAD4]">
                  in {formatStopwatch(elapsedMs)}
                </span>
              </h2>
              <p className="mt-1 text-sm text-[#526075] dark:text-[#94A3B8]">
                {lang === 'nl'
                  ? 'Gemiste landen/hoofdsteden zijn rood gemarkeerd op de kaart en in de lijst hieronder. Daag een vriend uit om jouw score en tijd te verslaan!'
                  : 'Missed countries/capitals are highlighted in red on the map and checklist below. Share a challenge link to see if a friend can beat your time!'}
              </p>
            </div>

            {/* Share Challenge Link, Share Text & PNG Scorecard */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="typing-copy-challenge-btn"
                onClick={handleCopyLink}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#003082] px-4 text-xs font-bold text-white transition-colors hover:bg-[#002363] dark:bg-[#FFC917] dark:text-[#0F1B2D] dark:hover:bg-[#F59E0B]"
              >
                {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                <span>
                  {copiedLink
                    ? lang === 'nl'
                      ? 'Uitdagingslink gekopieerd!'
                      : 'Challenge link copied!'
                    : lang === 'nl'
                      ? 'Kopieer Uitdagingslink'
                      : 'Copy Challenge Link'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyShareText}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#0F1B2D] hover:bg-[#F1F4F8] dark:border-[#334155] dark:bg-[#162238] dark:text-[#E2E8F0]"
              >
                {copiedText ? <Check className="h-3.5 w-3.5 text-[#0D9488]" /> : <Share2 className="h-3.5 w-3.5" />}
                <span>
                  {copiedText
                    ? lang === 'nl'
                      ? 'Tekst gekopieerd'
                      : 'Copied'
                    : lang === 'nl'
                      ? 'Deel uitslag'
                      : 'Share Result'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSavePng}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4DCE6] bg-white px-3.5 text-xs font-semibold text-[#003082] hover:bg-[#EEF3FA] dark:border-[#334155] dark:bg-[#162238] dark:text-[#93C5FD]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'nl' ? 'Deel als PNG' : 'Save PNG'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Single Flag Card Sprint Stage (in Flags mode when Card layout is active) */}
      {mode === 'flags' && flagsLayout === 'card' && activePromptCountry && !finished && !paused && (
        <section
          data-testid="flag-card-sprint-stage"
          className="mb-6 flex flex-col items-center rounded-2xl border border-[#D4DCE6] bg-white p-6 text-center shadow-xs sm:p-8 dark:border-[#243248] dark:bg-[#111B2E]"
        >
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#526075] dark:text-[#94A3B8]">
            <span>{CONTINENT_LABELS[activePromptCountry.continent][lang]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {lang === 'nl'
                ? `Nog ${remainingPool.length} vlaggen over`
                : `${remainingPool.length} flags remaining`}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-2 shadow-sm dark:border-[#334155] dark:bg-[#0B1220]">
            <SvgFlag
              iso2={activePromptCountry.iso2}
              hideCode
              className="h-32 w-52 sm:h-44 sm:w-72"
              title={lang === 'nl' ? 'Raad deze landenvlag' : 'Guess this national flag'}
            />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              data-testid="flag-card-skip-btn"
              onClick={handleSkipPrompt}
              disabled={remainingPool.length <= 1}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-white px-4 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#F1F4F8] disabled:opacity-40 dark:border-[#334155] dark:bg-[#162238] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'nl' ? 'Sla vlag over' : 'Skip flag'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Live Zoomable World / Continent Map (Countries & Capitals modes) */}
      {mode !== 'flags' && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#DFECF8] dark:border-[#243248] dark:bg-[#0A1628]">
          <ZoomableSvgMap
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            svgClassName="h-[290px] w-full sm:h-[390px]"
            ariaLabel={
              lang === 'nl'
                ? `Interactieve kaart voor ${CONTINENT_LABELS[scope].nl}`
                : `Interactive map for ${CONTINENT_LABELS[scope].en}`
            }
            lang={lang}
            maxScale={14}
            enableDoubleClickZoom
            resetKey={scope}
            focusBounds={activePromptBounds}
            focusPadding={64}
            focusMaxScale={7}
            focusLabel={
              activePromptCountry
                ? lang === 'nl'
                  ? `Zoom in op ${activePromptCountry.nameNl}`
                  : `Zoom to ${activePromptCountry.nameEn}`
                : undefined
            }
            testId="typing-quiz-map"
          >
            {({ scale }) => (
              <g>
                {renderedPaths.map(({ featureKey, isoNumeric, d }) => {
                  const c = poolByNumeric.get(isoNumeric);
                  const inScope = Boolean(c);
                  const isFound = c ? foundSet.has(c.iso2) : false;
                  const isActiveTarget =
                    Boolean(c) && activePromptCountry?.iso2 === c?.iso2 && !finished;
                  const isMissed = Boolean(c) && gaveUp && !isFound;

                  const customFill = isFound
                    ? foundFill
                    : isActiveTarget
                      ? targetFill
                      : isMissed
                        ? missedFill
                        : undefined;

                  const baseFillClass = customFill
                    ? ''
                    : inScope
                      ? 'fill-white dark:fill-[#1A2940]'
                      : 'fill-[#CBD5E1] dark:fill-[#111D30]';

                  return (
                    <path
                      key={featureKey}
                      d={d}
                      fill={customFill}
                      fillOpacity={inScope ? 1 : 0.55}
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                      strokeWidth={isActiveTarget ? 1.4 : 0.75}
                      className={`${baseFillClass} ${
                        isActiveTarget
                          ? 'stroke-[#003082] dark:stroke-white'
                          : 'stroke-[#8CA0B8] dark:stroke-[#3B506B]'
                      }`}
                    >
                      {(isFound || isMissed) && c && (
                        <title>
                          {lang === 'nl'
                            ? `${c.nameNl} — ${c.capitalNl}`
                            : `${c.nameEn} — ${c.capitalEn}`}
                        </title>
                      )}
                    </path>
                  );
                })}

                {/* Microstate markers so small nations (Vatican, Monaco, Singapore, Maldives, islands) stay crisp and visible */}
                {renderedMicrostates.map(({ country: c, x, y }) => {
                  const isFound = foundSet.has(c.iso2);
                  const isActiveTarget = activePromptCountry?.iso2 === c.iso2 && !finished;
                  const isMissed = gaveUp && !isFound;
                  const r = (isActiveTarget ? 5.2 : 3.2) / Math.pow(scale, 0.72);
                  const customFill = isFound
                    ? foundFill
                    : isActiveTarget
                      ? targetFill
                      : isMissed
                        ? missedFill
                        : undefined;

                  return (
                    <circle
                      key={`ms-${c.iso2}`}
                      cx={x}
                      cy={y}
                      r={r}
                      fill={customFill}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={isActiveTarget ? 1.5 : 1.0}
                      className={`${!customFill ? 'fill-white dark:fill-[#2B3E5A]' : ''} stroke-[#0F1B2D] dark:stroke-[#E2E8F0]`}
                    >
                      {(isFound || isMissed) && (
                        <title>
                          {lang === 'nl'
                            ? `${c.nameNl} — ${c.capitalNl}`
                            : `${c.nameEn} — ${c.capitalEn}`}
                        </title>
                      )}
                    </circle>
                  );
                })}
              </g>
            )}
          </ZoomableSvgMap>
        </div>
      )}

      {/* Checklist Grid (Hidden while paused to prevent peeking) */}
      {paused ? (
        <div className="rounded-2xl border border-[#D4DCE6] bg-white p-10 text-center dark:border-[#243248] dark:bg-[#111B2E]">
          <p className="font-display text-lg font-bold text-[#0F1B2D] dark:text-white">
            {lang === 'nl' ? 'Timer gepauzeerd' : 'Timer paused'}
          </p>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'nl'
              ? 'De lijst is tijdelijk verborgen terwijl de klok stilstaat.'
              : 'The checklist is hidden while the stopwatch is paused.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setPaused(false);
              window.setTimeout(() => inputRef.current?.focus(), 50);
            }}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#003082] px-5 text-sm font-semibold text-white dark:bg-[#FFC917] dark:text-[#0F1B2D]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'nl' ? 'Hervat quiz' : 'Resume quiz'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedChecklist.map((group) => {
            const groupFound = group.items.filter((c) => foundSet.has(c.iso2)).length;
            return (
              <section
                key={group.continent}
                className="rounded-2xl border border-[#D4DCE6] bg-white p-4 sm:p-5 dark:border-[#243248] dark:bg-[#111B2E]"
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#E2E7EE] pb-2.5 dark:border-[#243248]">
                  <h2 className="font-display text-base font-bold text-[#0F1B2D] dark:text-[#F1F5F9]">
                    {CONTINENT_LABELS[group.continent][lang]}
                  </h2>
                  <span className="font-mono text-xs font-semibold text-[#003082] tabular-nums dark:text-[#93C5FD]">
                    {groupFound} / {group.items.length}
                  </span>
                </div>

                <div
                  className={
                    mode === 'flags'
                      ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                      : 'grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
                  }
                >
                  {group.items.map((c) => {
                    const isFound = foundSet.has(c.iso2);
                    const isMissed = gaveUp && !isFound;
                    const isPrompt =
                      ((mode === 'capitals' && capitalsOrder === 'prompt') ||
                        (mode === 'flags' && flagsLayout === 'card')) &&
                      activePromptCountry?.iso2 === c.iso2 &&
                      !finished;
                    const cName = lang === 'nl' ? c.nameNl : c.nameEn;
                    const capName = lang === 'nl' ? c.capitalNl : c.capitalEn;

                    if (mode === 'flags') {
                      return (
                        <div
                          key={c.iso2}
                          className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition-colors ${
                            isFound
                              ? 'border-[#99F6E4] bg-[#F0FDFA] dark:border-[#115E59] dark:bg-[#042F2E]/60'
                              : isPrompt
                                ? 'border-[#FFC917] bg-[#FFFBEB] dark:border-[#D97706] dark:bg-[#451A03]/40'
                                : isMissed
                                  ? 'border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1220]'
                          }`}
                        >
                          <div className="overflow-hidden rounded border border-black/10 dark:border-white/10">
                            <SvgFlag
                              iso2={c.iso2}
                              hideCode={!isFound && !isMissed}
                              className="h-10 w-16 sm:h-11 sm:w-[72px]"
                              title={
                                isFound || isMissed
                                  ? cName
                                  : lang === 'nl'
                                    ? 'Landenvlag'
                                    : 'National flag'
                              }
                            />
                          </div>
                          <span
                            className={`mt-2 w-full truncate text-[11px] font-semibold ${
                              isFound
                                ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                                : isMissed
                                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                  : 'text-[#94A3B8] dark:text-[#475569]'
                            }`}
                          >
                            {isFound || isMissed ? cName : '• • •'}
                          </span>
                        </div>
                      );
                    }

                    if (mode === 'countries') {
                      return (
                        <div
                          key={c.iso2}
                          className={`flex min-h-[34px] items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                            isFound
                              ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] dark:border-[#115E59] dark:bg-[#042F2E]/60 dark:text-[#5EEAD4]'
                              : isMissed
                                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] dark:border-[#1E293B] dark:bg-[#0B1220] dark:text-[#475569]'
                          }`}
                        >
                          <span className="truncate font-semibold">
                            {isFound || isMissed ? cName : '• • •'}
                          </span>
                          {(isFound || isMissed) && (
                            <span className="ml-2 shrink-0 font-mono text-[10px] opacity-75">
                              {c.iso2}
                            </span>
                          )}
                        </div>
                      );
                    }

                    // Capitals mode: country visible on left, capital slot on right
                    return (
                      <div
                        key={c.iso2}
                        className={`flex min-h-[38px] items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                          isFound
                            ? 'border-[#99F6E4] bg-[#F0FDFA] dark:border-[#115E59] dark:bg-[#042F2E]/60'
                            : isPrompt
                              ? 'border-[#FFC917] bg-[#FFFBEB] dark:border-[#D97706] dark:bg-[#451A03]/40'
                              : isMissed
                                ? 'border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1220]'
                        }`}
                      >
                        <span className="truncate font-medium text-[#334155] dark:text-[#CBD5E1]">
                          {cName}
                        </span>
                        <span
                          className={`shrink-0 truncate font-semibold ${
                            isFound
                              ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                              : isMissed
                                ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'text-[#94A3B8] dark:text-[#475569]'
                          }`}
                        >
                          {isFound || isMissed ? capName : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Share Anytime Footer Tip (even mid-run if user wants to share a link for a specific continent) */}
      {!finished && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E7EE] bg-[#F8FAFC] px-4 py-3 text-xs text-[#526075] dark:border-[#243248] dark:bg-[#111B2E] dark:text-[#94A3B8]">
          <span>
            {lang === 'nl'
              ? 'Tip: je hoeft niet op Enter te drukken — zodra je een geldig Nederlands of Engels antwoord typt, wordt het direct goedgekeurd.'
              : 'Tip: no need to press Enter — as soon as you type any valid English or Dutch answer, it locks in automatically.'}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 font-semibold text-[#003082] hover:underline dark:text-[#93C5FD]"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>
              {copiedLink
                ? lang === 'nl'
                  ? 'Link gekopieerd!'
                  : 'Link copied!'
                : lang === 'nl'
                  ? 'Deel deze oefenmodus'
                  : 'Share this quiz link'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
