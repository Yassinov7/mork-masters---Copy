// API route for game actions (draw, discard, meld)
import { NextApiRequest, NextApiResponse } from 'next';
import { rooms } from '../index';
import { gameStates } from './start';
import { GameAction, Card, Meld } from '../../../../../lib/types';
import { validateMeld, calculateScores } from '../../../../../lib/gameLogic';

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
  
  if (room.status !== 'playing') {
    return res.status(400).json({ error: 'Game has not started yet' });
  }
  
  const gameState = gameStates[roomId];
  
  if (!gameState) {
    return res.status(404).json({ error: 'Game state not found' });
  }
  
  const action: GameAction = req.body;
  
  // Process action based on type
  switch (action.type) {
    case 'DRAW_CARD': {
      const { playerId, source } = action.payload;
      
      // Check if it's the player's turn
      if (gameState.currentTurn !== playerId) {
        return res.status(403).json({ error: 'Not your turn' });
      }
      
      // Draw card from deck or discard pile
      if (source === 'deck') {
        if (gameState.deck.length === 0) {
          // Reshuffle discard pile if deck is empty
          if (gameState.discardPile.length <= 1) {
            return res.status(400).json({ error: 'No cards left to draw' });
          }
          
          const topCard = gameState.discardPile.pop();
          gameState.deck = [...gameState.discardPile];
          gameState.discardPile = topCard ? [topCard] : [];
        }
        
        const card = gameState.deck.pop();
        if (card) {
          gameState.hands[playerId].push(card);
        }
      } else if (source === 'discard') {
        if (gameState.discardPile.length === 0) {
          return res.status(400).json({ error: 'Discard pile is empty' });
        }
        
        const card = gameState.discardPile.pop();
        if (card) {
          gameState.hands[playerId].push(card);
        }
      }
      
      // Update last action
      gameState.lastAction = {
        playerId,
        action: 'draw',
        timestamp: new Date(),
      };
      
      return res.status(200).json({
        message: 'Card drawn',
        hand: gameState.hands[playerId],
        discardPile: gameState.discardPile,
      });
    }
    
    case 'DISCARD_CARD': {
      const { playerId, cardIndex } = action.payload;
      
      // Check if it's the player's turn
      if (gameState.currentTurn !== playerId) {
        return res.status(403).json({ error: 'Not your turn' });
      }
      
      // Check if card index is valid
      if (cardIndex < 0 || cardIndex >= gameState.hands[playerId].length) {
        return res.status(400).json({ error: 'Invalid card index' });
      }
      
      // Remove card from hand and add to discard pile
      const card = gameState.hands[playerId].splice(cardIndex, 1)[0];
      gameState.discardPile.push(card);
      
      // Move to next player's turn
      const playerIds = room.players.map(p => p.id);
      const currentPlayerIndex = playerIds.indexOf(playerId);
      const nextPlayerIndex = (currentPlayerIndex + 1) % playerIds.length;
      gameState.currentTurn = playerIds[nextPlayerIndex];
      
      // Update last action
      gameState.lastAction = {
        playerId,
        action: 'discard',
        timestamp: new Date(),
      };
      
      return res.status(200).json({
        message: 'Card discarded',
        hand: gameState.hands[playerId],
        discardPile: gameState.discardPile,
        nextTurn: gameState.currentTurn,
      });
    }
    
    case 'CREATE_MELD': {
      const { playerId, cardIndices, meldType } = action.payload;
      
      // Check if it's the player's turn
      if (gameState.currentTurn !== playerId) {
        return res.status(403).json({ error: 'Not your turn' });
      }
      
      // Get player's team
      const player = room.players.find(p => p.id === playerId);
      if (!player) {
        return res.status(404).json({ error: 'Player not found' });
      }
      
      // Check if card indices are valid
      const hand = gameState.hands[playerId];
      if (cardIndices.some(index => index < 0 || index >= hand.length)) {
        return res.status(400).json({ error: 'Invalid card indices' });
      }
      
      // Get cards for the meld
      const meldCards: Card[] = cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .map(index => hand[index]);
      
      // Validate meld
      if (!validateMeld(meldCards)) {
        return res.status(400).json({ error: 'Invalid meld' });
      }
      
      // Create meld
      const meld: Meld = {
        id: `meld-${Date.now()}`,
        cards: meldCards,
        type: meldType,
        playerId,
        teamId: player.team,
      };
      
      // Add meld to game state
      gameState.melds.push(meld);
      
      // Remove cards from hand
      cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .forEach(index => {
          hand.splice(index, 1);
        });
      
      // Update scores
      const scores = calculateScores(gameState);
      gameState.scores = scores;
      
      // Update last action
      gameState.lastAction = {
        playerId,
        action: meldType === 'mork' ? 'mork' : 'meld',
        timestamp: new Date(),
      };
      
      // Check if player has won (no cards left)
      if (hand.length === 0) {
        room.status = 'finished';
        
        return res.status(200).json({
          message: 'Game over! Player has no cards left',
          winner: playerId,
          team: player.team,
          melds: gameState.melds,
          scores: gameState.scores,
        });
      }
      
      return res.status(200).json({
        message: 'Meld created',
        hand: gameState.hands[playerId],
        melds: gameState.melds,
        scores: gameState.scores,
      });
    }
    
    case 'ADD_TO_MELD': {
      const { playerId, meldId, cardIndices } = action.payload;
      
      // Check if it's the player's turn
      if (gameState.currentTurn !== playerId) {
        return res.status(403).json({ error: 'Not your turn' });
      }
      
      // Find the meld
      const meldIndex = gameState.melds.findIndex(m => m.id === meldId);
      if (meldIndex === -1) {
        return res.status(404).json({ error: 'Meld not found' });
      }
      
      // Check if card indices are valid
      const hand = gameState.hands[playerId];
      if (cardIndices.some(index => index < 0 || index >= hand.length)) {
        return res.status(400).json({ error: 'Invalid card indices' });
      }
      
      // Get cards to add
      const cardsToAdd: Card[] = cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .map(index => hand[index]);
      
      // Add cards to meld
      const updatedMeld = {
        ...gameState.melds[meldIndex],
        cards: [...gameState.melds[meldIndex].cards, ...cardsToAdd],
      };
      
      // Validate the updated meld
      if (!validateMeld(updatedMeld.cards)) {
        return res.status(400).json({ error: 'Invalid meld after adding cards' });
      }
      
      // Update the meld
      gameState.melds[meldIndex] = updatedMeld;
      
      // Remove cards from hand
      cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .forEach(index => {
          hand.splice(index, 1);
        });
      
      // Update scores
      const scores = calculateScores(gameState);
      gameState.scores = scores;
      
      // Update last action
      gameState.lastAction = {
        playerId,
        action: 'meld',
        timestamp: new Date(),
      };
      
      // Check if player has won (no cards left)
      if (hand.length === 0) {
        room.status = 'finished';
        
        return res.status(200).json({
          message: 'Game over! Player has no cards left',
          winner: playerId,
          melds: gameState.melds,
          scores: gameState.scores,
        });
      }
      
      return res.status(200).json({
        message: 'Cards added to meld',
        hand: gameState.hands[playerId],
        melds: gameState.melds,
        scores: gameState.scores,
      });
    }
    
    case 'DECLARE_MORK': {
      const { playerId, cardIndices } = action.payload;
      
      // Check if it's the player's turn
      if (gameState.currentTurn !== playerId) {
        return res.status(403).json({ error: 'Not your turn' });
      }
      
      // Get player's team
      const player = room.players.find(p => p.id === playerId);
      if (!player) {
        return res.status(404).json({ error: 'Player not found' });
      }
      
      // Check if card indices are valid
      const hand = gameState.hands[playerId];
      if (cardIndices.some(index => index < 0 || index >= hand.length)) {
        return res.status(400).json({ error: 'Invalid card indices' });
      }
      
      // Get cards for the mork
      const morkCards: Card[] = cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .map(index => hand[index]);
      
      // Create mork meld
      const meld: Meld = {
        id: `mork-${Date.now()}`,
        cards: morkCards,
        type: 'mork',
        playerId,
        teamId: player.team,
      };
      
      // Add meld to game state
      gameState.melds.push(meld);
      
      // Remove cards from hand
      cardIndices
        .sort((a, b) => b - a) // Sort in descending order to avoid index shifting
        .forEach(index => {
          hand.splice(index, 1);
        });
      
      // Update scores (mork has special scoring)
      gameState.scores[player.team] += 50; // Example: 50 points for a mork
      
      // Update last action
      gameState.lastAction = {
        playerId,
        action: 'mork',
        timestamp: new Date(),
      };
      
      // Check if player has won (no cards left)
      if (hand.length === 0) {
        room.status = 'finished';
        
        return res.status(200).json({
          message: 'Game over! Player has no cards left',
          winner: playerId,
          team: player.team,
          melds: gameState.melds,
          scores: gameState.scores,
        });
      }
      
      return res.status(200).json({
        message: 'Mork declared',
        hand: gameState.hands[playerId],
        melds: gameState.melds,
        scores: gameState.scores,
      });
    }
    
    default:
      return res.status(400).json({ error: 'Invalid action type' });
  }
}