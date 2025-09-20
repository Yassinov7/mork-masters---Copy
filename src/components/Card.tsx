// Card component for displaying playing cards
import React from 'react';
import { Card as CardType } from '../../lib/types';

interface CardProps {
  card: CardType;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
}

const suitSymbols = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const Card: React.FC<CardProps> = ({ card, onClick, selected = false, disabled = false }) => {
  const { suit, rank } = card;
  
  const handleClick = () => {
    if (!disabled && onClick) {
      onClick();
    }
  };
  
  return (
    <div
      className={`card card-${suit} ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={handleClick}
      style={{
        transform: selected ? 'translateY(-10px)' : 'translateY(0)',
        boxShadow: selected ? '0 4px 8px rgba(0, 0, 0, 0.3)' : '0 2px 4px rgba(0, 0, 0, 0.2)',
        opacity: disabled ? 0.7 : 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      <div className="card-top">
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{suitSymbols[suit]}</div>
      </div>
      
      <div className="card-center">
        <div className="card-suit card-suit-large">{suitSymbols[suit]}</div>
      </div>
      
      <div className="card-bottom">
        <div className="card-rank">{rank}</div>
        <div className="card-suit">{suitSymbols[suit]}</div>
      </div>
    </div>
  );
};

export default Card;