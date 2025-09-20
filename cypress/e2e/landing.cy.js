// End-to-end tests for the landing page
describe('Landing Page', () => {
  beforeEach(() => {
    // Visit the landing page before each test
    cy.visit('/');
  });

  it('should display the title and description', () => {
    cy.get('h1').should('contain', 'Mork Masters');
    cy.get('p').should('contain', 'A multiplayer card game for 4 players');
  });

  it('should have a player name input field', () => {
    cy.get('input#playerName').should('exist');
    cy.get('label[for="playerName"]').should('contain', 'Your Name');
  });

  it('should have a create room button', () => {
    cy.get('button').contains('Create New Room').should('exist');
  });

  it('should show an error when trying to create a room without a name', () => {
    cy.get('button').contains('Create New Room').click();
    cy.get('p.text-error').should('contain', 'Please enter your name');
  });

  it('should create a room when a name is provided', () => {
    // Intercept the API call
    cy.intercept('POST', '/api/room', {
      statusCode: 201,
      body: {
        roomId: 'test-room-id',
        playerId: 'test-player-id',
        room: {
          id: 'test-room-id',
          name: "Test Player's Room",
          players: [
            {
              id: 'test-player-id',
              name: 'Test Player',
              team: 'A',
              isHost: true,
            },
          ],
          status: 'waiting',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    }).as('createRoom');

    // Enter a player name
    cy.get('input#playerName').type('Test Player');

    // Click the create room button
    cy.get('button').contains('Create New Room').click();

    // Wait for the API call
    cy.wait('@createRoom');

    // Check that we're redirected to the room page
    cy.url().should('include', '/room/test-room-id');
  });

  it('should display available rooms', () => {
    // Intercept the API call
    cy.intercept('GET', '/api/room', {
      statusCode: 200,
      body: [
        {
          id: 'room-1',
          name: "Player 1's Room",
          playerCount: 2,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'room-2',
          name: "Player 2's Room",
          playerCount: 1,
          createdAt: new Date().toISOString(),
        },
      ],
    }).as('getRooms');

    // Visit the landing page
    cy.visit('/');

    // Wait for the API call
    cy.wait('@getRooms');

    // Check that the rooms are displayed
    cy.get('h2').contains('Available Rooms').should('exist');
    cy.get('h3').contains("Player 1's Room").should('exist');
    cy.get('h3').contains("Player 2's Room").should('exist');
    cy.get('p').contains('Players: 2/4').should('exist');
    cy.get('p').contains('Players: 1/4').should('exist');
  });

  it('should join a room when the join button is clicked', () => {
    // Intercept the API calls
    cy.intercept('GET', '/api/room', {
      statusCode: 200,
      body: [
        {
          id: 'room-1',
          name: "Player 1's Room",
          playerCount: 2,
          createdAt: new Date().toISOString(),
        },
      ],
    }).as('getRooms');

    cy.intercept('POST', '/api/room/room-1', {
      statusCode: 200,
      body: {
        roomId: 'room-1',
        playerId: 'test-player-id',
        room: {
          id: 'room-1',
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
          ],
          status: 'waiting',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    }).as('joinRoom');

    // Visit the landing page
    cy.visit('/');

    // Wait for the API call
    cy.wait('@getRooms');

    // Enter a player name
    cy.get('input#playerName').type('Test Player');

    // Click the join button
    cy.get('button').contains('Join').click();

    // Wait for the API call
    cy.wait('@joinRoom');

    // Check that we're redirected to the room page
    cy.url().should('include', '/room/room-1');
  });
});