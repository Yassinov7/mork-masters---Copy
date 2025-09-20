// Core game logic for Mork Masters
import { Card, Suit, Rank, GameState, Meld } from './types';

// Define card suits and ranks
const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const ranks: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// Custom error class for game logic errors
export class GameLogicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameLogicError';
  }
}

// Generate a deck of cards
export function generateDeck(): Card[] {
    try {
        const deck: Card[] = [];
        for (const suit of suits) {
            for (const rank of ranks) {
                deck.push({ suit, rank });
            }
        }
        return deck;
    } catch (error) {
        console.error('Error generating deck:', error);
        throw new GameLogicError('Failed to generate deck');
    }
}

// Shuffle the deck
export function shuffleDeck(deck: Card[]): Card[] {
    try {
        if (!deck || !Array.isArray(deck) || deck.length === 0) {
            throw new GameLogicError('Invalid deck provided for shuffling');
        }
        
        // Create a copy of the deck to avoid mutating the original
        const shuffledDeck = [...deck];
        for (let i = shuffledDeck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledDeck[i], shuffledDeck[j]] = [shuffledDeck[j], shuffledDeck[i]];
        }
        return shuffledDeck;
    } catch (error) {
        if (error instanceof GameLogicError) {
            throw error;
        }
        console.error('Error shuffling deck:', error);
        throw new GameLogicError('Failed to shuffle deck');
    }
}

// Initialize game state
export function initializeGame(players: string[]): {
    deck: Card[];
    hands: Record<string, Card[]>;
    discardPile: Card[];
    melds: Meld[];
} {
    try {
        if (!players || !Array.isArray(players) || players.length !== 4) {
            throw new GameLogicError('Exactly 4 players are required to initialize the game');
        }
        
        const deck = shuffleDeck(generateDeck());
        const hands: Record<string, Card[]> = {};

        for (const player of players) {
            if (!player || typeof player !== 'string') {
                throw new GameLogicError('Invalid player ID');
            }
            hands[player] = deck.splice(0, 13); // Each player gets 13 cards
        }

        return {
            deck,
            hands,
            discardPile: [],
            melds: [],
        };
    } catch (error) {
        if (error instanceof GameLogicError) {
            throw error;
        }
        console.error('Error initializing game:', error);
        throw new GameLogicError('Failed to initialize game');
    }
}

// Function to validate melds
export function validateMeld(meld: Card[]): boolean {
    try {
        if (!meld || !Array.isArray(meld)) {
            throw new GameLogicError('Invalid meld provided for validation');
        }
        
        if (meld.length < 3) {
            return false; // A meld must have at least 3 cards
        }

        // Validate each card in the meld
        for (const card of meld) {
            if (!card || !card.suit || !card.rank) {
                throw new GameLogicError('Invalid card in meld');
            }
            
            if (!suits.includes(card.suit as Suit)) {
                throw new GameLogicError(`Invalid suit: ${card.suit}`);
            }
            
            if (!ranks.includes(card.rank as Rank)) {
                throw new GameLogicError(`Invalid rank: ${card.rank}`);
            }
        }

        // Check if it's a set (same rank, different suits)
        const isSet = meld.every(card => card.rank === meld[0].rank);
        if (isSet) {
            // Check that all suits are different
            const suits = new Set(meld.map(card => card.suit));
            return suits.size === meld.length;
        }

        // Check if it's a run (same suit, consecutive ranks)
        const isSameSuit = meld.every(card => card.suit === meld[0].suit);
        if (isSameSuit) {
            const rankOrder = ranks.reduce((order, rank, index) => {
                order[rank] = index;
                return order;
            }, {} as Record<Rank, number>);
            
            const sortedMeld = [...meld].sort((a, b) => rankOrder[a.rank] - rankOrder[b.rank]);
            
            // Check if ranks are consecutive
            for (let i = 1; i < sortedMeld.length; i++) {
                if (rankOrder[sortedMeld[i].rank] !== rankOrder[sortedMeld[i-1].rank] + 1) {
                    return false;
                }
            }
            
            return true;
        }

        // If it's neither a set nor a run, it's not a valid meld
        return false;
    } catch (error) {
        if (error instanceof GameLogicError) {
            throw error;
        }
        console.error('Error validating meld:', error);
        throw new GameLogicError('Failed to validate meld');
    }
}

// Function to calculate scores
export function calculateScores(gameState: Partial<GameState>): Record<string, number> {
    try {
        if (!gameState) {
            throw new GameLogicError('Invalid game state provided for score calculation');
        }
        
        if (!gameState.hands) {
            return { 'A': 0, 'B': 0 };
        }
        
        const scores: Record<string, number> = {
            'A': 0,
            'B': 0
        };
        
        // Add points for melds
        if (gameState.melds && Array.isArray(gameState.melds)) {
            for (const meld of gameState.melds) {
                if (!meld || !meld.teamId || !meld.type) {
                    console.warn('Invalid meld found in game state, skipping for score calculation');
                    continue;
                }
                
                // Example scoring: 10 points per meld, 50 points for mork
                if (meld.type === 'mork') {
                    scores[meld.teamId] += 50;
                } else {
                    scores[meld.teamId] += 10;
                }
            }
        }
        
        return scores;
    } catch (error) {
        if (error instanceof GameLogicError) {
            throw error;
        }
        console.error('Error calculating scores:', error);
        throw new GameLogicError('Failed to calculate scores');
    }
}