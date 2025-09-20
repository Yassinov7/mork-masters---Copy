// Unit tests for game logic
import { generateDeck, shuffleDeck, initializeGame, validateMeld, calculateScores } from '../lib/gameLogic';
import { Card } from '../lib/types';

describe('Game Logic', () => {
  describe('generateDeck', () => {
    it('should generate a deck with 52 cards', () => {
      const deck = generateDeck();
      expect(deck.length).toBe(52);
    });
    
    it('should have 13 cards for each suit', () => {
      const deck = generateDeck();
      const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
      
      for (const suit of suits) {
        const suitCards = deck.filter(card => card.suit === suit);
        expect(suitCards.length).toBe(13);
      }
    });
    
    it('should have 4 cards for each rank', () => {
      const deck = generateDeck();
      const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
      
      for (const rank of ranks) {
        const rankCards = deck.filter(card => card.rank === rank);
        expect(rankCards.length).toBe(4);
      }
    });
  });
  
  describe('shuffleDeck', () => {
    it('should return a deck with the same number of cards', () => {
      const deck = generateDeck();
      const shuffled = shuffleDeck([...deck]);
      expect(shuffled.length).toBe(deck.length);
    });
    
    it('should not mutate the original deck', () => {
      const originalDeck = generateDeck();
      const originalFirstCard = { ...originalDeck[0] };
      shuffleDeck(originalDeck);
      expect(originalDeck[0]).toEqual(originalFirstCard);
    });
    
    it('should return a different order of cards', () => {
      const deck = generateDeck();
      const shuffled = shuffleDeck([...deck]);
      
      // This test might occasionally fail due to random chance
      // but it's very unlikely that a shuffle would result in the same order
      let sameOrderCount = 0;
      for (let i = 0; i < deck.length; i++) {
        if (deck[i].suit === shuffled[i].suit && deck[i].rank === shuffled[i].rank) {
          sameOrderCount++;
        }
      }
      
      // Allow for some cards to remain in the same position by chance
      // but most should be different
      expect(sameOrderCount).toBeLessThan(deck.length / 2);
    });
  });
  
  describe('initializeGame', () => {
    it('should distribute 13 cards to each player', () => {
      const players = ['player1', 'player2', 'player3', 'player4'];
      const gameState = initializeGame(players);
      
      for (const player of players) {
        expect(gameState.hands[player].length).toBe(13);
      }
    });
    
    it('should have the remaining cards in the deck', () => {
      const players = ['player1', 'player2', 'player3', 'player4'];
      const gameState = initializeGame(players);
      
      // 52 cards - (4 players * 13 cards) = 0 cards remaining
      expect(gameState.deck.length).toBe(0);
    });
    
    it('should initialize an empty discard pile', () => {
      const players = ['player1', 'player2', 'player3', 'player4'];
      const gameState = initializeGame(players);
      
      expect(gameState.discardPile.length).toBe(0);
    });
    
    it('should initialize an empty melds array', () => {
      const players = ['player1', 'player2', 'player3', 'player4'];
      const gameState = initializeGame(players);
      
      expect(gameState.melds.length).toBe(0);
    });
  });
  
  describe('validateMeld', () => {
    it('should validate a valid set (same rank, different suits)', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'diamonds', rank: '5' },
        { suit: 'clubs', rank: '5' },
      ];
      
      expect(validateMeld(meld)).toBe(true);
    });
    
    it('should validate a valid run (same suit, consecutive ranks)', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'hearts', rank: '6' },
        { suit: 'hearts', rank: '7' },
      ];
      
      expect(validateMeld(meld)).toBe(true);
    });
    
    it('should reject a meld with less than 3 cards', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'diamonds', rank: '5' },
      ];
      
      expect(validateMeld(meld)).toBe(false);
    });
    
    it('should reject an invalid set (duplicate suits)', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'hearts', rank: '5' }, // Duplicate suit
        { suit: 'diamonds', rank: '5' },
      ];
      
      expect(validateMeld(meld)).toBe(false);
    });
    
    it('should reject an invalid run (non-consecutive ranks)', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'hearts', rank: '6' },
        { suit: 'hearts', rank: '8' }, // Gap in sequence
      ];
      
      expect(validateMeld(meld)).toBe(false);
    });
    
    it('should reject an invalid run (mixed suits)', () => {
      const meld: Card[] = [
        { suit: 'hearts', rank: '5' },
        { suit: 'diamonds', rank: '6' }, // Different suit
        { suit: 'hearts', rank: '7' },
      ];
      
      expect(validateMeld(meld)).toBe(false);
    });
  });
  
  describe('calculateScores', () => {
    it('should calculate scores based on team melds', () => {
      const gameState = {
        hands: {
          'player1': [{ suit: 'hearts', rank: '2' }],
          'player2': [{ suit: 'diamonds', rank: '3' }],
          'player3': [{ suit: 'clubs', rank: '4' }],
          'player4': [{ suit: 'spades', rank: '5' }],
        },
        melds: [
          {
            id: 'meld1',
            cards: [
              { suit: 'hearts', rank: '5' },
              { suit: 'hearts', rank: '6' },
              { suit: 'hearts', rank: '7' },
            ],
            type: 'run',
            playerId: 'player1',
            teamId: 'A',
          },
          {
            id: 'meld2',
            cards: [
              { suit: 'diamonds', rank: '5' },
              { suit: 'clubs', rank: '5' },
              { suit: 'spades', rank: '5' },
            ],
            type: 'set',
            playerId: 'player2',
            teamId: 'B',
          },
          {
            id: 'meld3',
            cards: [
              { suit: 'diamonds', rank: 'J' },
              { suit: 'diamonds', rank: 'Q' },
              { suit: 'diamonds', rank: 'K' },
              { suit: 'diamonds', rank: 'A' },
            ],
            type: 'mork',
            playerId: 'player3',
            teamId: 'A',
          },
        ],
      };
      
      const scores = calculateScores(gameState);
      expect(scores['A']).toBe(60); // 10 points for run + 50 points for mork
      expect(scores['B']).toBe(10); // 10 points for set
    });
    
    it('should return empty scores if no hands are provided', () => {
      const gameState = {};
      const scores = calculateScores(gameState);
      expect(Object.keys(scores).length).toBe(0);
    });
    
    it('should initialize scores for teams A and B even without melds', () => {
      const gameState = {
        hands: {
          'player1': [{ suit: 'hearts', rank: '2' }],
          'player2': [{ suit: 'diamonds', rank: '3' }],
        },
      };
      
      const scores = calculateScores(gameState);
      expect(scores['A']).toBe(0);
      expect(scores['B']).toBe(0);
    });
  });
});