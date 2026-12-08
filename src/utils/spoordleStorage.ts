import { SpoordleRoundScore } from '../engine/spoordleLogic';

const SPOORDLE_KEYS = {
  IN_PROGRESS: 'spoordle_inprogress_v1',
  HISTORY: 'spoordle_history_v1',
  SURVIVAL_BEST: 'spoordle_survival_best_v1',
};

export interface SpoordleInProgressRun {
  dayNum: number;
  dateKey: string;
  roundIdx: number;
  scores: SpoordleRoundScore[];
  updatedAt: number;
}

export interface SpoordleDayRecord {
  dayNum: number;
  dateKey: string;
  totalScore: number;
  maxScore: number;
  scores: SpoordleRoundScore[];
  completedAt: number;
}

export interface SpoordleSurvivalBest {
  bestStreak: number;
  bestScore: number;
  achievedAt: number;
}

export interface SpoordleStatsSummary {
  daysPlayed: number;
  avgScore: number;
  bestScore: number;
  currentStreak: number;
  maxStreak: number;
  totalRoutesPlayed: number;
  avgDiffMinutes: number;
  perfectCount: number;
  transferCorrect: number;
  transferTotal: number;
  transferAccuracyPct: number;
  survivalBestStreak: number;
  survivalBestScore: number;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSpoordleInProgressMap(): Record<number, SpoordleInProgressRun> {
  if (typeof localStorage === 'undefined') return {};
  return safeParse<Record<number, SpoordleInProgressRun>>(
    localStorage.getItem(SPOORDLE_KEYS.IN_PROGRESS),
    {}
  );
}

export function loadSpoordleInProgress(dayNum: number): SpoordleInProgressRun | null {
  const map = loadSpoordleInProgressMap();
  return map[dayNum] ?? null;
}

export function saveSpoordleInProgress(run: SpoordleInProgressRun): void {
  if (typeof localStorage === 'undefined') return;
  const map = loadSpoordleInProgressMap();
  map[run.dayNum] = run;
  localStorage.setItem(SPOORDLE_KEYS.IN_PROGRESS, JSON.stringify(map));
}

export function clearSpoordleInProgress(dayNum: number): void {
  if (typeof localStorage === 'undefined') return;
  const map = loadSpoordleInProgressMap();
  if (map[dayNum]) {
    delete map[dayNum];
    localStorage.setItem(SPOORDLE_KEYS.IN_PROGRESS, JSON.stringify(map));
  }
}

export function loadSpoordleHistory(): Record<number, SpoordleDayRecord> {
  if (typeof localStorage === 'undefined') return {};
  return safeParse<Record<number, SpoordleDayRecord>>(
    localStorage.getItem(SPOORDLE_KEYS.HISTORY),
    {}
  );
}

export function saveSpoordleDayRecord(
  record: SpoordleDayRecord
): Record<number, SpoordleDayRecord> {
  const map = loadSpoordleHistory();
  map[record.dayNum] = record;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SPOORDLE_KEYS.HISTORY, JSON.stringify(map));
  }
  return map;
}

export function loadSpoordleSurvivalBest(): SpoordleSurvivalBest {
  if (typeof localStorage === 'undefined') {
    return { bestStreak: 0, bestScore: 0, achievedAt: 0 };
  }
  return safeParse<SpoordleSurvivalBest>(localStorage.getItem(SPOORDLE_KEYS.SURVIVAL_BEST), {
    bestStreak: 0,
    bestScore: 0,
    achievedAt: 0,
  });
}

export function updateSpoordleSurvivalBest(
  streak: number,
  score: number
): SpoordleSurvivalBest {
  const prev = loadSpoordleSurvivalBest();
  const next: SpoordleSurvivalBest = {
    bestStreak: Math.max(prev.bestStreak, streak),
    bestScore: Math.max(prev.bestScore, score),
    achievedAt:
      streak > prev.bestStreak || score > prev.bestScore ? Date.now() : prev.achievedAt,
  };
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SPOORDLE_KEYS.SURVIVAL_BEST, JSON.stringify(next));
  }
  return next;
}

export function computeSpoordleStats(
  history: Record<number, SpoordleDayRecord>,
  survivalBest: SpoordleSurvivalBest,
  todayDayNum: number
): SpoordleStatsSummary {
  const entries = Object.values(history).sort((a, b) => a.dayNum - b.dayNum);
  const daysPlayed = entries.length;
  const totalScores = entries.map((e) => e.totalScore);
  const avgScore =
    daysPlayed > 0 ? Math.round(totalScores.reduce((a, b) => a + b, 0) / daysPlayed) : 0;
  const bestScore = daysPlayed > 0 ? Math.max(...totalScores) : 0;

  // Compute current & max day streak
  const playedDays = new Set(entries.map((e) => e.dayNum));
  let currentStreak = 0;
  let cursor = playedDays.has(todayDayNum) ? todayDayNum : todayDayNum - 1;
  while (cursor >= 1 && playedDays.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  let maxStreak = 0;
  let run = 0;
  let prevDay = -1;
  for (const e of entries) {
    if (prevDay !== -1 && e.dayNum === prevDay + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > maxStreak) maxStreak = run;
    prevDay = e.dayNum;
  }

  let totalRoutesPlayed = 0;
  let totalDiff = 0;
  let perfectCount = 0;
  let transferCorrect = 0;
  let transferTotal = 0;

  for (const e of entries) {
    for (const r of e.scores) {
      totalRoutesPlayed += 1;
      const diff = Math.abs(r.guess - r.realTime);
      totalDiff += diff;
      if (diff <= 5) perfectCount += 1;
      if (r.hadTransfer) {
        transferTotal += 1;
        if (r.transferCorrect) transferCorrect += 1;
      }
    }
  }

  return {
    daysPlayed,
    avgScore,
    bestScore,
    currentStreak,
    maxStreak,
    totalRoutesPlayed,
    avgDiffMinutes: totalRoutesPlayed > 0 ? Math.round((totalDiff / totalRoutesPlayed) * 10) / 10 : 0,
    perfectCount,
    transferCorrect,
    transferTotal,
    transferAccuracyPct:
      transferTotal > 0 ? Math.round((transferCorrect / transferTotal) * 100) : 0,
    survivalBestStreak: survivalBest.bestStreak,
    survivalBestScore: survivalBest.bestScore,
  };
}
