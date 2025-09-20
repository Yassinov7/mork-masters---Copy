// MeldArea component for displaying team melds
import React from 'react';
import Card from './Card';
import { Meld } from '../../lib/types';

interface MeldAreaProps {
  teamId: 'A' | 'B';
  melds: Meld[];
  onMeldSelect?: (meldId: string) => void;
}

const MeldArea: React.FC<MeldAreaProps> = ({ teamId, melds, onMeldSelect }) => {
  const teamMelds = melds.filter((meld) => meld.teamId === teamId);
  
  return (
    <div className={`meld-area team-${teamId.toLowerCase()}`}>
      <h3 className="text-center mb-sm">Team {teamId} Melds</h3>
      
      {teamMelds.length === 0 ? (
        <p className="text-center text-secondary">No melds yet</p>
      ) : (
        <div className="melds-container">
          {teamMelds.map((meld) => (
            <div
              key={meld.id}
              className={`meld ${meld.type}`}
              onClick={() => onMeldSelect && onMeldSelect(meld.id)}
            >
              <div className="meld-cards">
                {meld.cards.map((card, index) => (
                  <div
                    key={`${card.suit}-${card.rank}-${index}`}
                    className="meld-card"
                    style={{
                      position: 'relative',
                      left: `${index * 20}px`,
                      zIndex: index,
                    }}
                  >
                    <Card card={card} disabled />
                  </div>
                ))}
              </div>
              <div className="meld-type">
                {meld.type === 'run' && 'Run'}
                {meld.type === 'set' && 'Set'}
                {meld.type === 'mork' && 'Mork!'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MeldArea;