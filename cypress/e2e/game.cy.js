// End-to-end tests for the game board
describe('Game Board', () => {
  beforeEach(() => {
    // Set up localStorage with player info
    cy.window().then((win) => {
      win.localStorage.setItem('playerId', 'player-1');
      win.localStorage.setItem('playerName', 'Player 1');
      win.localStorage.setItem('roomId', 'test-room-id');
    });

    // Intercept the API call to get room details
    cy.intercept('GET', '/api/room/test-room-id', {
      statusCode: 200,
      body: {
        id: 'test-room-id',
        name: "Player 1's Room",
        players: [
          {
            id: 'player-1',
            name: 'Player 1',
            team: 'A',
            isHost: true,
          },
          {
            id: 'player-2',
            name: 'Player 2',
            team: 'B',
            isHost: false,
          },
          {
            id: 'player-3',
            name: 'Player 3',
            team: 'A',
            isHost: false,
          },
          {
            id: 'player-4',
            name: 'Player 4',
            team: 'B',
            isHost: false,
          },
        ],
        status: 'playing',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }).as('getRoomDetails');

    // Mock the game state
    cy.intercept('POST', '/api/room/test-room-id/start', {
      statusCode: 200,
      body: {
        message: 'Game started',
        gameState: {
          currentTurn: 'player-1',
          discardPile: [
            { suit: 'hearts', rank: '10' },
          ],
          melds: [],
          scores: {
            'A': 0,
            'B': 0,
          },
        },
      },
    }).as('startGame');

    // Visit the room page
    cy.visit('/room/test-room-id');

    // Wait for the API calls
    cy.wait('@getRoomDetails');
    cy.wait('@startGame');
  });

  it('should display the scoreboard', () => {
    cy.get('.scoreboard').should('exist');
    cy.get('.score.team-a').should('contain', 'Team A');
    cy.get('.score.team-b').should('contain', 'Team B');
    cy.get('.score.team-a').should('contain', '0 points');
    cy.get('.score.team-b').should('contain', '0 points');
  });

  it('should display the player\'s hand', () => {
    cy.get('.player-hand-container').should('exist');
    cy.get('.player-hand-container h3').should('contain', 'Your Hand');
  });

  it('should display the draw and discard piles', () => {
    cy.get('.pile.deck-pile').should('exist');
    cy.get('.pile.discard-pile').should('exist');
    cy.get('.pile.deck-pile').should('contain', 'Deck');
    cy.get('.pile.discard-pile').should('contain', 'Discard');
  });

  it('should display the team meld areas', () => {
    cy.get('.meld-area.team-a').should('exist');
    cy.get('.meld-area.team-b').should('exist');
    cy.get('.meld-area.team-a h3').should('contain', 'Team A Melds');
    cy.get('.meld-area.team-b h3').should('contain', 'Team B Melds');
  });

  it('should display the turn indicator', () => {
    cy.get('.turn-indicator').should('exist');
    cy.get('.turn-indicator').should('contain', "It's your turn");
  });

  it('should display action buttons when it\'s the player\'s turn', () => {
    cy.get('.action-buttons').should('exist');
    cy.get('.action-buttons button').contains('Discard').should('exist');
    cy.get('.action-buttons button').contains('Create Meld').should('exist');
    cy.get('.action-buttons button').contains('Declare Mork!').should('exist');
  });

  it('should draw a card from the deck when clicked', () => {
    // Intercept the API call
    cy.intercept('POST', '/api/room/test-room-id/action', {
      statusCode: 200,
      body: {
        message: 'Card drawn',
        hand: [
          { suit: 'hearts', rank: '2' },
          { suit: 'diamonds', rank: '5' },
          { suit: 'clubs', rank: '10' },
        ],
        discardPile: [
          { suit: 'hearts', rank: '10' },
        ],
      },
    }).as('drawCard');

    // Click the deck pile
    cy.get('.pile.deck-pile').click();

    // Wait for the API call
    cy.wait('@drawCard');

    // Check that the card is added to the player's hand
    cy.get('.player-hand .card').should('have.length', 3);
  });

  it('should discard a card when the discard action is selected', () => {
    // Intercept the API call
    cy.intercept('POST', '/api/room/test-room-id/action', {
      statusCode: 200,
      body: {
        message: 'Card discarded',
        hand: [
          { suit: 'diamonds', rank: '5' },
          { suit: 'clubs', rank: '10' },
        ],
        discardPile: [
          { suit: 'hearts', rank: '2' },
          { suit: 'hearts', rank: '10' },
        ],
        nextTurn: 'player-2',
      },
    }).as('discardCard');

    // First, mock drawing a card
    cy.intercept('POST', '/api/room/test-room-id/action', {
      statusCode: 200,
      body: {
        message: 'Card drawn',
        hand: [
          { suit: 'hearts', rank: '2' },
          { suit: 'diamonds', rank: '5' },
          { suit: 'clubs', rank: '10' },
        ],
        discardPile: [
          { suit: 'hearts', rank: '10' },
        ],
      },
    }).as('drawCard');

    // Click the deck pile
    cy.get('.pile.deck-pile').click();

    // Wait for the API call
    cy.wait('@drawCard');

    // Click the discard action button
    cy.get('.action-buttons button').contains('Discard').click();

    // Click a card in the player's hand
    cy.get('.player-hand .card').first().click();

    // Wait for the API call
    cy.wait('@discardCard');

    // Check that the card is removed from the player's hand
    cy.get('.player-hand .card').should('have.length', 2);

    // Check that the turn indicator changes
    cy.get('.turn-indicator').should('contain', 'Waiting for Player 2');
  });

  it('should create a meld when the create meld action is selected', () => {
    // Intercept the API call
    cy.intercept('POST', '/api/room/test-room-id/action', {
      statusCode: 200,
      body: {
        message: 'Meld created',
        hand: [],
        melds: [
          {
            id: 'meld-1',
            cards: [
              { suit: 'hearts', rank: '2' },
              { suit: 'diamonds', rank: '5' },
              { suit: 'clubs', rank: '10' },
            ],
            type: 'set',
            playerId: 'player-1',
            teamId: 'A',
          },
        ],
        scores: {
          'A': 10,
          'B': 0,
        },
      },
    }).as('createMeld');

    // First, mock drawing a card
    cy.intercept('POST', '/api/room/test-room-id/action', {
      statusCode: 200,
      body: {
        message: 'Card drawn',
        hand: [
          { suit: 'hearts', rank: '2' },
          { suit: 'diamonds', rank: '5' },
          { suit: 'clubs', rank: '10' },
        ],
        discardPile: [
          { suit: 'hearts', rank: '10' },
        ],
      },
    }).as('drawCard');

    // Click the deck pile
    cy.get('.pile.deck-pile').click();

    // Wait for the API call
    cy.wait('@drawCard');

    // Click the create meld action button
    cy.get('.action-buttons button').contains('Create Meld').click();

    // Select all cards in the player's hand
    cy.get('.player-hand .card').each(($card) => {
      cy.wrap($card).click();
    });

    // Click the play selected cards button
    cy.get('button').contains('Create Meld with Selected Cards').click();

    // Wait for the API call
    cy.wait('@createMeld');

    // Check that the meld is created
    cy.get('.meld-area.team-a .meld').should('exist');
    cy.get('.meld-area.team-a .meld-type').should('contain', 'Set');

    // Check that the score is updated
    cy.get('.score.team-a').should('contain', '10 points');
  });
});