import React, { createContext, useContext } from 'react';
import { GameId } from '../data/i18n';
import { RegionFilter } from '../engine/hubHelpers';

export interface ActiveGameSessionContextValue {
  gameId: GameId;
  seed: string;
  region: RegionFilter;
  playerName: string;
  avatarColor: string;
  streak: number;
  /** True when already inside a Friend Challenge / Playlist runner */
  isFriendChallenge?: boolean;
  /** Optional handler to navigate directly to another game page */
  onSelectGame?: (gameId: GameId) => void;
}

const GameSessionContext = createContext<ActiveGameSessionContextValue | null>(null);

export const GameSessionProvider: React.FC<{
  value: ActiveGameSessionContextValue | null;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <GameSessionContext.Provider value={value}>{children}</GameSessionContext.Provider>
);

export function useGameSessionContext(): ActiveGameSessionContextValue | null {
  return useContext(GameSessionContext);
}
