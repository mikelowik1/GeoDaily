import { GameId } from '../data/i18n';
import { RegionFilter } from '../engine/hubHelpers';
import { MatchGameSelection } from '../engine/multiplayerTypes';

const HISTORY_STORAGE_KEY = 'dailyglobe_challenge_history_v1';
const MAX_HISTORY_RECORDS = 30;

export type ChallengeOutcome = 'win' | 'loss' | 'tie' | 'host';

export interface ChallengeOpponentSnapshot {
  name: string;
  color: string;
  score: number;
}

export interface ChallengeHistoryRecord {
  id: string;
  createdAt: number;
  kind: 'challenge' | 'playlist';
  title: string;
  seed: string;
  selection?: MatchGameSelection;
  roundCount?: 1 | 3 | 5;
  games?: GameId[];
  region: RegionFilter;
  hardMode: boolean;
  myScore: number;
  myMaxScore: number;
  opponents: ChallengeOpponentSnapshot[];
  outcome: ChallengeOutcome;
  shareUrl: string;
}

export interface RivalRecordSummary {
  key: string;
  name: string;
  color: string;
  matches: number;
  wins: number;
  ties: number;
  losses: number;
  avgMargin: number;
  lastPlayedAt: number;
  lastRecord: ChallengeHistoryRecord;
}

export function loadChallengeHistory(): ChallengeHistoryRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is ChallengeHistoryRecord =>
        Boolean(r) &&
        typeof r === 'object' &&
        typeof r.id === 'string' &&
        typeof r.title === 'string' &&
        typeof r.shareUrl === 'string'
    );
  } catch {
    return [];
  }
}

export function saveChallengeHistory(records: ChallengeHistoryRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records.slice(0, MAX_HISTORY_RECORDS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordChallengeHistory(entry: ChallengeHistoryRecord): ChallengeHistoryRecord[] {
  const existing = loadChallengeHistory();
  const deduped = existing.filter((r) => r.id !== entry.id);
  const next = [entry, ...deduped]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_HISTORY_RECORDS);
  saveChallengeHistory(next);
  return next;
}

export function clearChallengeHistory(): ChallengeHistoryRecord[] {
  saveChallengeHistory([]);
  return [];
}

export function mergeChallengeHistory(
  incoming: ChallengeHistoryRecord[]
): ChallengeHistoryRecord[] {
  if (!Array.isArray(incoming) || incoming.length === 0) return loadChallengeHistory();
  const map = new Map<string, ChallengeHistoryRecord>();
  for (const r of loadChallengeHistory()) {
    map.set(r.id, r);
  }
  for (const r of incoming) {
    if (r && typeof r.id === 'string' && typeof r.shareUrl === 'string') {
      const prev = map.get(r.id);
      if (!prev || r.createdAt > prev.createdAt) {
        map.set(r.id, r);
      }
    }
  }
  const merged = Array.from(map.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_HISTORY_RECORDS);
  saveChallengeHistory(merged);
  return merged;
}

/**
 * Aggregates local head-to-head W-T-L records and average point margin per rival.
 */
export function computeRivalSummaries(records: ChallengeHistoryRecord[]): RivalRecordSummary[] {
  const byRival = new Map<
    string,
    {
      name: string;
      color: string;
      matches: number;
      wins: number;
      ties: number;
      losses: number;
      marginSum: number;
      lastPlayedAt: number;
      lastRecord: ChallengeHistoryRecord;
    }
  >();

  // Sort oldest-to-newest so latest metadata wins naturally
  const chronological = [...records].sort((a, b) => a.createdAt - b.createdAt);

  for (const rec of chronological) {
    if (!rec.opponents || rec.opponents.length === 0) continue;
    for (const opp of rec.opponents) {
      const cleanName = opp.name.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      const diff = rec.myScore - opp.score;
      const prev = byRival.get(key) ?? {
        name: cleanName,
        color: opp.color || '#003082',
        matches: 0,
        wins: 0,
        ties: 0,
        losses: 0,
        marginSum: 0,
        lastPlayedAt: rec.createdAt,
        lastRecord: rec,
      };
      prev.name = cleanName;
      prev.color = opp.color || prev.color;
      prev.matches += 1;
      if (diff > 0) prev.wins += 1;
      else if (diff < 0) prev.losses += 1;
      else prev.ties += 1;
      prev.marginSum += diff;
      if (rec.createdAt >= prev.lastPlayedAt) {
        prev.lastPlayedAt = rec.createdAt;
        prev.lastRecord = rec;
      }
      byRival.set(key, prev);
    }
  }

  return Array.from(byRival.entries())
    .map(([key, v]) => ({
      key,
      name: v.name,
      color: v.color,
      matches: v.matches,
      wins: v.wins,
      ties: v.ties,
      losses: v.losses,
      avgMargin: Math.round(v.marginSum / Math.max(1, v.matches)),
      lastPlayedAt: v.lastPlayedAt,
      lastRecord: v.lastRecord,
    }))
    .sort((a, b) => b.matches - a.matches || b.lastPlayedAt - a.lastPlayedAt);
}
