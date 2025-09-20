// Types for Mork Masters game

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string;
  name: string;
  team: 'A' | 'B';
  isHost: boolean;
}

export interface Meld {
  id: string;
  cards: Card[];
  type: 'run' | 'set' | 'mork';
  playerId: string;
  teamId: 'A' | 'B';
}

export interface Room {
  id: string;
  name: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'finished';
  createdAt: Date;
  updatedAt: Date;
}

export interface GameState {
  roomId: string;
  deck: Card[];
  hands: Record<string, Card[]>; // playerId -> cards
  discardPile: Card[];
  melds: Meld[];
  currentTurn: string; // playerId
  scores: Record<string, number>; // teamId -> score
  lastAction?: {
    playerId: string;
    action: 'draw' | 'discard' | 'meld' | 'mork';
    timestamp: Date;
  };
}

export type GameAction = 
  | { type: 'JOIN_ROOM'; payload: { playerId: string; playerName: string; team?: 'A' | 'B' } }
  | { type: 'START_GAME'; payload: { roomId: string } }
  | { type: 'DRAW_CARD'; payload: { playerId: string; source: 'deck' | 'discard' } }
  | { type: 'DISCARD_CARD'; payload: { playerId: string; cardIndex: number } }
  | { type: 'CREATE_MELD'; payload: { playerId: string; cardIndices: number[]; meldType: 'run' | 'set' | 'mork' } }
  | { type: 'ADD_TO_MELD'; payload: { playerId: string; meldId: string; cardIndices: number[] } }
  | { type: 'DECLARE_MORK'; payload: { playerId: string; cardIndices: number[] } };