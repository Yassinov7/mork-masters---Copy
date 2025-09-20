// API route for starting a game in a room
import { NextApiRequest, NextApiResponse } from 'next';
import { rooms } from '../index';
import { initializeGame } from '../../../../../lib/gameLogic';
import { GameState } from '../../../../../lib/types';

// In-memory storage for game states (replace with database in production)
const gameStates: Record<string, GameState> = {};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  const { id } = req.query;
  const roomId = Array.isArray(id) ? id[0] : id;
  
  if (!roomId || !rooms[roomId]) {
    return res.status(404).json({ error: 'Room not found' });
  }
  
  const room = rooms[roomId];
  const { playerId } = req.body;
  
  // Check if the requester is the host
  const player = room.players.find(p => p.id === playerId);
  
  if (!player || !player.isHost) {
    return res.status(403).json({ error: 'Only the host can start the game' });
  }
  
  // Check if there are enough players (4 players required)
  if (room.players.length !== 4) {
    return res.status(400).json({ error: 'Need exactly 4 players to start the game' });
  }
  
  // Check if teams are balanced (2 players per team)
  const teamACount = room.players.filter(p => p.team === 'A').length;
  const teamBCount = room.players.filter(p => p.team === 'B').length;
  
  if (teamACount !== 2 || teamBCount !== 2) {
    return res.status(400).json({ error: 'Teams must be balanced (2 players per team)' });
  }
  
  // Initialize game state
  const playerIds = room.players.map(p => p.id);
  const initialGameState = initializeGame(playerIds);
  
  const gameState: GameState = {
    roomId,
    deck: initialGameState.deck,
    hands: initialGameState.hands,
    discardPile: initialGameState.discardPile,
    melds: initialGameState.melds,
    currentTurn: playerIds[0], // First player starts
    scores: {
      'A': 0,
      'B': 0,
    },
    lastAction: {
      playerId: player.id,
      action: 'draw',
      timestamp: new Date(),
    },
  };
  
  // Store game state
  gameStates[roomId] = gameState;
  
  // Update room status
  room.status = 'playing';
  room.updatedAt = new Date();
  
  return res.status(200).json({
    message: 'Game started',
    gameState: {
      currentTurn: gameState.currentTurn,
      discardPile: gameState.discardPile,
      melds: gameState.melds,
      scores: gameState.scores,
    },
  });
}

// Export gameStates for other API routes to use
export { gameStates };