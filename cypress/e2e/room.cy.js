// End-to-end tests for the room page
describe('Room Page', () => {
  beforeEach(() => {
    // Set up localStorage with player info
    cy.window().then((win) => {
      win.localStorage.setItem('playerId', 'test-player-id');
      win.localStorage.setItem('playerName', 'Test Player');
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
            id: 'test-player-id',
            name: 'Test Player',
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
        status: 'waiting',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }).as('getRoomDetails');

    // Visit the room page
    cy.visit('/room/test-room-id');

    // Wait for the API call
    cy.wait('@getRoomDetails');
  });

  it('should display the room name and code', () => {
    cy.get('h1').should('contain', "Player 1's Room");
    cy.get('p').should('contain', 'Room Code: test-room-id');
  });

  it('should display the list of players', () => {
    cy.get('h2').should('contain', 'Players (4/4)');
    cy.get('h3').should('contain', 'Player 1 (Host)');
    cy.get('h3').should('contain', 'Test Player');
    cy.get('h3').should('contain', 'Player 3');
    cy.get('h3').should('contain', 'Player 4');
  });

  it('should display team assignments', () => {
    cy.get('p.text-team-a').should('contain', 'Team A');
    cy.get('p.text-team-b').should('contain', 'Team B');
  });

  it('should have a switch team button for the current player', () => {
    cy.get('button').contains('Switch Team').should('exist');
  });

  it('should have a leave room button', () => {
    cy.get('button').contains('Leave Room').should('exist');
  });

  it('should switch teams when the switch team button is clicked', () => {
    // Intercept the API call
    cy.intercept('PUT', '/api/room/test-room-id', {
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
            id: 'test-player-id',
            name: 'Test Player',
            team: 'A', // Changed from B to A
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
        status: 'waiting',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }).as('switchTeam');

    // Click the switch team button
    cy.get('button').contains('Switch Team').click();

    // Wait for the API call
    cy.wait('@switchTeam');

    // Check that the team has changed
    cy.get('h3').contains('Test Player').parent().find('p').should('contain', 'Team A');
  });

  it('should leave the room when the leave room button is clicked', () => {
    // Intercept the API call
    cy.intercept('DELETE', '/api/room/test-room-id', {
      statusCode: 200,
      body: {
        message: 'Room left',
      },
    }).as('leaveRoom');

    // Click the leave room button
    cy.get('button').contains('Leave Room').click();

    // Wait for the API call
    cy.wait('@leaveRoom');

    // Check that we're redirected to the home page
    cy.url().should('eq', Cypress.config().baseUrl + '/');
  });

  it('should start the game when the start game button is clicked (host only)', () => {
    // Update localStorage to make the current player the host
    cy.window().then((win) => {
      win.localStorage.setItem('playerId', 'player-1');
      win.localStorage.setItem('playerName', 'Player 1');
    });

    // Reload the page
    cy.reload();

    // Wait for the API call
    cy.wait('@getRoomDetails');

    // Intercept the API call
    cy.intercept('POST', '/api/room/test-room-id/start', {
      statusCode: 200,
      body: {
        message: 'Game started',
        gameState: {
          currentTurn: 'player-1',
          discardPile: [],
          melds: [],
          scores: {
            'A': 0,
            'B': 0,
          },
        },
      },
    }).as('startGame');

    // Click the start game button
    cy.get('button').contains('Start Game').click();

    // Wait for the API call
    cy.wait('@startGame');

    // Check that the game board is displayed
    cy.get('.game-board').should('exist');
    cy.get('.scoreboard').should('exist');
    cy.get('.player-hand').should('exist');
  });
});