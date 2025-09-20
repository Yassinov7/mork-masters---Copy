// PlayerHand component for displaying the player's hand of cards
import React, { useState } from 'react';
import Card from './Card';
import { Card as CardType } from '../../lib/types';

interface PlayerHandProps {
  cards: CardType[];
  onCardSelect?: (cardIndex: number) => void;
  onCardPlay?: (cardIndices: number[]) => void;
  isCurrentTurn: boolean;
}

const PlayerHand: React.FC<PlayerHandProps> = ({
  cards,
  onCardSelect,
  onCardPlay,
  isCurrentTurn,
}) => {
  const [selectedCardIndices, setSelectedCardIndices] = useState<number[]>([]);
  
  const handleCardClick = (index: number) => {
    if (!isCurrentTurn) return;
    
    if (onCardSelect) {
      onCardSelect(index);
      return;
    }
    
    // Toggle card selection
    setSelectedCardIndices((prev) => {
      if (prev.includes(index)) {
        return prev.filter((i) => i !== index);
      } else {
        return [...prev, index];
      }
    });
  };
  
  const handlePlayCards = () => {
    if (onCardPlay && selectedCardIndices.length > 0) {
      onCardPlay(selectedCardIndices);
      setSelectedCardIndices([]);
    }
  };
  
  return (
    <div className="player-hand-container">
      <h3 className="text-center mb-sm">Your Hand</h3>
      
      <div className="player-hand">
        {cards.map((card, index) => (
          <Card
            key={`${card.suit}-${card.rank}-${index}`}
            card={card}
            onClick={() => handleCardClick(index)}
            selected={selectedCardIndices.includes(index)}
            disabled={!isCurrentTurn}
          />
        ))}
      </div>
      
      {isCurrentTurn && selectedCardIndices.length > 0 && (
        <div className="text-center mt-md">
          <button className="btn btn-primary" onClick={handlePlayCards}>
            Play Selected Cards
          </button>
        </div>
      )}
    </div>
  );
};

export default PlayerHand;