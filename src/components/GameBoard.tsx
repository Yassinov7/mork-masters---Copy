// GameBoard component for the main game interface
import React, { useState, useEffect } from 'react';
import Card from './Card';
import PlayerHand from './PlayerHand';
import MeldArea from './MeldArea';
import { Card as CardType, GameState, Player, GameAction } from '../../lib/types';
import socketClient, { SocketEvents } from '../../lib/socketClient';

interface GameBoardProps {
  roomId: string;
  playerId: string;
  initialGameState: GameState;
  players: Player[];
}

const GameBoard: React.FC<GameBoardProps> = ({
  roomId,
  playerId,
  initialGameState,
  players,
}) => {
  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [actionType, setActionType] = useState<'discard' | 'meld' | 'mork' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Get player's team
  const player = players.find((p) => p.id === playerId);
  const playerTeam = player?.team || 'A';
  
  // Check if it's the player's turn
  const isPlayerTurn = gameState.currentTurn === playerId;
  
  // Listen for game updates from Socket.IO
  useEffect(() => {
    socketClient.on(SocketEvents.GAME_UPDATE, ({ gameState: newGameState }) => {
      setGameState(newGameState);
    });
    
    return () => {
      socketClient.off(SocketEvents.GAME_UPDATE);
    };
  }, []);
  
  // Draw a card from the deck or discard pile
  const handleDrawCard = async (source: 'deck' | 'discard') => {
    if (!isPlayerTurn) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const action: GameAction = {
        type: 'DRAW_CARD',
        payload: {
          playerId,
          source,
        },
      };
      
      // Send action to server
      const response = await fetch(`/api/room/${roomId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(action),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Update local game state
        setGameState((prev) => ({
          ...prev,
          hands: {
            ...prev.hands,
            [playerId]: data.hand,
          },
          discardPile: data.discardPile,
        }));
        
        // Emit action to other players via Socket.IO
        socketClient.sendGameAction(roomId, action);
      } else {
        setError(data.error || 'Failed to draw card');
      }
    } catch (error) {
      console.error('Failed to draw card:', error);
      setError('Failed to draw card');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Discard a card
  const handleDiscardCard = async (cardIndex: number) => {
    if (!isPlayerTurn) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const action: GameAction = {
        type: 'DISCARD_CARD',
        payload: {
          playerId,
          cardIndex,
        },
      };
      
      // Send action to server
      const response = await fetch(`/api/room/${roomId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(action),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Update local game state
        setGameState((prev) => ({
          ...prev,
          hands: {
            ...prev.hands,
            [playerId]: data.hand,
          },
          discardPile: data.discardPile,
          currentTurn: data.nextTurn,
        }));
        
        // Emit action to other players via Socket.IO
        socketClient.sendGameAction(roomId, action);
      } else {
        setError(data.error || 'Failed to discard card');
      }
    } catch (error) {
      console.error('Failed to discard card:', error);
      setError('Failed to discard card');
    } finally {
      setIsLoading(false);
      setSelectedCards([]);
      setActionType(null);
    }
  };
  
  // Create a meld
  const handleCreateMeld = async (cardIndices: number[], meldType: 'run' | 'set' | 'mork') => {
    if (!isPlayerTurn) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const action: GameAction = {
        type: 'CREATE_MELD',
        payload: {
          playerId,
          cardIndices,
          meldType,
        },
      };
      
      // Send action to server
      const response = await fetch(`/api/room/${roomId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(action),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Update local game state
        setGameState((prev) => ({
          ...prev,
          hands: {
            ...prev.hands,
            [playerId]: data.hand,
          },
          melds: data.melds,
          scores: data.scores,
        }));
        
        // Emit action to other players via Socket.IO
        socketClient.sendGameAction(roomId, action);
      } else {
        setError(data.error || 'Failed to create meld');
      }
    } catch (error) {
      console.error('Failed to create meld:', error);
      setError('Failed to create meld');
    } finally {
      setIsLoading(false);
      setSelectedCards([]);
      setActionType(null);
    }
  };
  
  // Handle card selection
  const handleCardSelect = (cardIndex: number) => {
    if (!isPlayerTurn) return;
    
    if (actionType === 'discard') {
      // For discard, only one card can be selected
      handleDiscardCard(cardIndex);
    } else {
      // For melds, multiple cards can be selected
      setSelectedCards((prev) => {
        if (prev.includes(cardIndex)) {
          return prev.filter((i) => i !== cardIndex);
        } else {
          return [...prev, cardIndex];
        }
      });
    }
  };
  
  // Handle action button click
  const handleActionClick = (action: 'discard' | 'meld' | 'mork') => {
    setActionType(action);
    setSelectedCards([]);
  };
  
  // Handle play selected cards
  const handlePlaySelectedCards = () => {
    if (selectedCards.length === 0) return;
    
    if (actionType === 'discard') {
      handleDiscardCard(selectedCards[0]);
    } else if (actionType === 'meld') {
      handleCreateMeld(selectedCards, 'set'); // Default to 'set', can be improved with validation
    } else if (actionType === 'mork') {
      handleCreateMeld(selectedCards, 'mork');
    }
  };
  
  return (
    <div className="game-board">
      {/* Scoreboard */}
      <div className="scoreboard">
        <div className="score team-a">
          <h3>Team A</h3>
          <p>{gameState.scores['A']} points</p>
        </div>
        <div className="score team-b">
          <h3>Team B</h3>
          <p>{gameState.scores['B']} points</p>
        </div>
      </div>
      
      {/* Game area */}
      <div className="game-area">
        {/* Team A melds */}
        <MeldArea teamId="A" melds={gameState.melds} />
        
        {/* Center area with draw and discard piles */}
        <div className="center-area">
          <div className="piles">
            <div className="pile deck-pile" onClick={() => handleDrawCard('deck')}>
              {gameState.deck.length > 0 && (
                <div className="pile-card">
                  <div className="card card-back">
                    <div className="card-back-design" />
                  </div>
                </div>
              )}
              <p className="text-center">Deck ({gameState.deck.length})</p>
            </div>
            
            <div className="pile discard-pile" onClick={() => handleDrawCard('discard')}>
              {gameState.discardPile.length > 0 && (
                <div className="pile-card">
                  <Card card={gameState.discardPile[gameState.discardPile.length - 1]} disabled />
                </div>
              )}
              <p className="text-center">Discard ({gameState.discardPile.length})</p>
            </div>
          </div>
          
          {/* Current turn indicator */}
          <div className="turn-indicator">
            <p>
              {isPlayerTurn
                ? "It's your turn"
                : `Waiting for ${players.find((p) => p.id === gameState.currentTurn)?.name || 'other player'}`}
            </p>
          </div>
          
          {/* Action buttons */}
          {isPlayerTurn && (
            <div className="action-buttons">
              <button
                className={`btn ${actionType === 'discard' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => handleActionClick('discard')}
                disabled={isLoading}
              >
                Discard
              </button>
              <button
                className={`btn ${actionType === 'meld' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => handleActionClick('meld')}
                disabled={isLoading}
              >
                Create Meld
              </button>
              <button
                className={`btn ${actionType === 'mork' ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => handleActionClick('mork')}
                disabled={isLoading}
              >
                Declare Mork!
              </button>
            </div>
          )}
          
          {/* Error message */}
          {error && (
            <p className="text-error">{error}</p>
          )}
        </div>
        
        {/* Team B melds */}
        <MeldArea teamId="B" melds={gameState.melds} />
      </div>
      
      {/* Player's hand */}
      <PlayerHand
        cards={gameState.hands[playerId] || []}
        onCardSelect={handleCardSelect}
        isCurrentTurn={isPlayerTurn}
      />
      
      {/* Play selected cards button */}
      {isPlayerTurn && selectedCards.length > 0 && actionType && (
        <div className="text-center mt-md">
          <button
            className="btn btn-primary"
            onClick={handlePlaySelectedCards}
            disabled={isLoading}
          >
            {actionType === 'discard' && 'Discard Selected Card'}
            {actionType === 'meld' && 'Create Meld with Selected Cards'}
            {actionType === 'mork' && 'Declare Mork with Selected Cards'}
          </button>
        </div>
      )}
    </div>
  );
};

export default GameBoard;