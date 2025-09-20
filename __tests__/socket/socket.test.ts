// Integration tests for Socket.IO communication
import { Server } from 'socket.io';
import { createServer } from 'http';
import Client from 'socket.io-client';
import { AddressInfo } from 'net';

describe('Socket.IO Server', () => {
  let io, serverSocket, clientSocket, httpServer;

  beforeAll((done) => {
    // Create HTTP server
    httpServer = createServer();
    
    // Create Socket.IO server
    io = new Server(httpServer);
    
    // Start server on a random port
    httpServer.listen(() => {
      const port = (httpServer.address() as AddressInfo).port;
      
      // Set up server-side socket handlers
      io.on('connection', (socket) => {
        serverSocket = socket;
        
        // Join room event
        socket.on('join_room', ({ roomId, playerId }) => {
          socket.join(roomId);
          socket.to(roomId).emit('player_joined', {
            playerId,
            room: {
              id: roomId,
              name: 'Test Room',
              players: [
                {
                  id: playerId,
                  name: 'Test Player',
                  team: 'A',
                  isHost: true,
                },
              ],
              status: 'waiting',
            },
          });
        });
        
        // Leave room event
        socket.on('leave_room', ({ roomId, playerId }) => {
          socket.leave(roomId);
          socket.to(roomId).emit('player_left', {
            playerId,
            room: {
              id: roomId,
              name: 'Test Room',
              players: [],
              status: 'waiting',
            },
          });
        });
        
        // Game action event
        socket.on('game_action', ({ roomId, action }) => {
          socket.to(roomId).emit('game_update', {
            action,
            gameState: {
              roomId,
              deck: [],
              hands: {},
              discardPile: [],
              melds: [],
              currentTurn: 'player-id',
              scores: {
                'A': 0,
                'B': 0,
              },
            },
          });
        });
        
        // Chat message event
        socket.on('send_message', ({ roomId, playerId, message }) => {
          io.to(roomId).emit('receive_message', {
            playerId,
            message,
            timestamp: new Date(),
          });
        });
      });
      
      // Connect client socket
      clientSocket = Client(`http://localhost:${port}`);
      clientSocket.on('connect', done);
    });
  });

  afterAll(() => {
    // Clean up
    io.close();
    clientSocket.close();
    httpServer.close();
  });

  test('should join a room', (done) => {
    // Create a second client to receive the player_joined event
    const port = (httpServer.address() as AddressInfo).port;
    const clientSocket2 = Client(`http://localhost:${port}`);
    
    clientSocket2.on('connect', () => {
      // Join the same room
      clientSocket2.emit('join_room', { roomId: 'test-room', playerId: 'player-2' });
      
      // Listen for player_joined event
      clientSocket2.on('player_joined', (data) => {
        expect(data.playerId).toBe('player-1');
        expect(data.room.id).toBe('test-room');
        expect(data.room.players.length).toBe(1);
        expect(data.room.players[0].name).toBe('Test Player');
        
        clientSocket2.close();
        done();
      });
      
      // First client joins the room
      clientSocket.emit('join_room', { roomId: 'test-room', playerId: 'player-1' });
    });
  });

  test('should send and receive game actions', (done) => {
    // Create a second client to receive the game_update event
    const port = (httpServer.address() as AddressInfo).port;
    const clientSocket2 = Client(`http://localhost:${port}`);
    
    clientSocket2.on('connect', () => {
      // Join the same room
      clientSocket2.emit('join_room', { roomId: 'test-room', playerId: 'player-2' });
      
      // Listen for game_update event
      clientSocket2.on('game_update', (data) => {
        expect(data.action.type).toBe('DRAW_CARD');
        expect(data.action.payload.playerId).toBe('player-1');
        expect(data.gameState.roomId).toBe('test-room');
        
        clientSocket2.close();
        done();
      });
      
      // First client sends a game action
      clientSocket.emit('game_action', {
        roomId: 'test-room',
        action: {
          type: 'DRAW_CARD',
          payload: {
            playerId: 'player-1',
            source: 'deck',
          },
        },
      });
    });
  });

  test('should send and receive chat messages', (done) => {
    // Create a second client to receive the chat message
    const port = (httpServer.address() as AddressInfo).port;
    const clientSocket2 = Client(`http://localhost:${port}`);
    
    clientSocket2.on('connect', () => {
      // Join the same room
      clientSocket2.emit('join_room', { roomId: 'test-room', playerId: 'player-2' });
      
      // Listen for receive_message event
      clientSocket2.on('receive_message', (data) => {
        expect(data.playerId).toBe('player-1');
        expect(data.message).toBe('Hello, world!');
        
        clientSocket2.close();
        done();
      });
      
      // First client sends a chat message
      clientSocket.emit('send_message', {
        roomId: 'test-room',
        playerId: 'player-1',
        message: 'Hello, world!',
      });
    });
  });
});