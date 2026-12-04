import { GameId } from '../data/i18n';
import { RegionFilter } from './gameLogic';

export type MultiplayerMode = 'async' | 'live';
export type MatchGameSelection = GameId | 'party_mix';
export type MatchStatus = 'waiting' | 'active' | 'finished';
export type RoundPhase = 'playing' | 'reveal';

export interface MatchConfig {
  gameSelection: MatchGameSelection;
  roundCount: 3 | 5 | 10;
  timerSeconds: 0 | 15 | 30 | 60;
  region: RegionFilter;
}

export interface MatchParticipant {
  userId: string;
  displayName: string;
  avatarColor: string;
  totalScore: number;
  completedRounds: number;
  online?: boolean;
}

export interface RoundSubmission {
  roundIndex: number;
  userId: string;
  displayName: string;
  avatarColor: string;
  guessPayload: {
    // Spoor-dle payload
    guessedMinutes?: number;
    transferStationId?: string | null;
    transferBonus?: number;
    // Pinpointer payload
    pinLat?: number;
    pinLon?: number;
    distanceKm?: number;
    // Country guess games payload
    guessesCount?: number;
    solved?: boolean;
    label?: string;
  };
  score: number;
  timeTakenMs: number;
}

export interface MatchRoundDescriptor {
  roundIndex: number;
  gameId: 'spoordle' | 'pinpointer' | 'silhouette' | 'flagreveal';
  roundSeed: string;
}

export interface MatchRecord {
  id: string;
  joinCode: string;
  hostId: string;
  mode: MultiplayerMode;
  seed: string;
  config: MatchConfig;
  status: MatchStatus;
  currentRound: number;
  roundPhase: RoundPhase;
  roundStartedAt: number | null;
  createdAt: number;
  expiresAt: number;
  participants: MatchParticipant[];
  submissions: RoundSubmission[];
  rounds: MatchRoundDescriptor[];
}

export interface LeagueMemberScore {
  userId: string;
  displayName: string;
  avatarColor: string;
  dailyScores: Record<string, Record<string, number>>; // date -> gameId -> score
}

export interface PrivateLeague {
  id: string;
  inviteCode: string;
  name: string;
  createdAt: number;
  hostId: string;
  members: LeagueMemberScore[];
}

export function buildMatchRounds(seed: string, config: MatchConfig): MatchRoundDescriptor[] {
  const rounds: MatchRoundDescriptor[] = [];
  const partyCycle: Array<'spoordle' | 'pinpointer' | 'silhouette' | 'flagreveal'> = [
    'spoordle',
    'pinpointer',
    'silhouette',
    'flagreveal',
  ];

  for (let i = 0; i < config.roundCount; i++) {
    let gameId: 'spoordle' | 'pinpointer' | 'silhouette' | 'flagreveal' = 'spoordle';
    if (config.gameSelection === 'party_mix') {
      gameId = partyCycle[i % partyCycle.length];
    } else if (
      config.gameSelection === 'spoordle' ||
      config.gameSelection === 'pinpointer' ||
      config.gameSelection === 'silhouette' ||
      config.gameSelection === 'flagreveal'
    ) {
      gameId = config.gameSelection;
    } else {
      gameId = 'silhouette';
    }
    rounds.push({
      roundIndex: i,
      gameId,
      roundSeed: `${seed}:r${i}`,
    });
  }
  return rounds;
}
