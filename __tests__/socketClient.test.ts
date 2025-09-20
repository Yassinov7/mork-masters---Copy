// Unit tests for Socket.IO client
import socketClient, { SocketEvents } from '../lib/socketClient';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { AddressInfo } from 'net';
import { GameAction } from '../lib/types';

describe('Socket.IO Client', () => {
  let io: Server;
  let httpServer: ReturnType<typeof createServer>;
  let serverSocket: any;
  let port: number;

  beforeAll((done) => {
    // Create HTTP server
    httpServer = createServer();
    
    // Create Socket.IO server
    io = new Server(httpServer);
    
    // Start server on a random port
    httpServer.listen(() => {
      port = (httpServer.address() as AddressInfo).port;
      
      // Set up server-side socket handlers
      io.on('connection', (socket) => {
        serverSocket = socket;
        done();
      });
    });
  });

  afterAll(() => {
    // Clean up
    io.close();
    httpServer.close();
  });

  beforeEach(() => {
    // Disconnect socket before each test
    socketClient.disconnect();
    
    // Override the server URL to use the test server
    (socketClient as any).serverUrl = `http://localhost:${port}`;
  });

  it('should connect to the Socket.IO server', async () => {
    const socket = await socketClient.connect();
    expect(socket).toBeDefined();
    expect(socketClient.isConnected()).toBe(true);
    expect(socketClient.getSocketId()).toBeDefined();
  });

  it('should disconnect from the Socket.IO server', async () => {
    await socketClient.connect();
    expect(socketClient.isConnected()).toBe(true);
    
    socketClient.disconnect();
    expect(socketClient.isConnected()).toBe(false);
    expect(socketClient.getSocketId()).toBeNull();
  });

  it('should join a room', async () => {
    // Set up server-side event listener
    const joinRoomPromise = new Promise<void>((resolve) => {
      io.on('connection', (socket) => {
        socket.on(SocketEvents.JOIN_ROOM, ({ roomId, playerId }) => {
          expect(roomId).toBe('test-room');
          expect(playerId).toBe('test-player');
          resolve();
        });
      });
    });
    
    // Connect and join room
    await socketClient.connect();
    socketClient.joinRoom('test-room', 'test-player');
    
    // Wait for server to receive the event
    await joinRoomPromise;
  });

  it('should leave a room', async () => {
    // Set up server-side event listener
    const leaveRoomPromise = new Promise<void>((resolve) => {
      io.on('connection', (socket) => {
        socket.on(SocketEvents.LEAVE_ROOM, ({ roomId, playerId }) => {
          expect(roomId).toBe('test-room');
          expect(playerId).toBe('test-player');
          resolve();
        });
      });
    });
    
    // Connect and leave room
    await socketClient.connect();
    socketClient.leaveRoom('test-room', 'test-player');
    
    // Wait for server to receive the event
    await leaveRoomPromise;
  });

  it('should send a game action', async () => {
    // Set up server-side event listener
    const gameActionPromise = new Promise<void>((resolve) => {
      io.on('connection', (socket) => {
        socket.on(SocketEvents.GAME_ACTION, ({ roomId, action }) => {
          expect(roomId).toBe('test-room');
          expect(action.type).toBe('DRAW_CARD');
          expect(action.payload.playerId).toBe('test-player');
          expect(action.payload.source).toBe('deck');
          resolve();
        });
      });
    });
    
    // Connect and send game action
    await socketClient.connect();
    const action: GameAction = {
      type: 'DRAW_CARD',
      payload: {
        playerId: 'test-player',
        source: 'deck',
      },
    };
    socketClient.sendGameAction('test-room', action);
    
    // Wait for server to receive the event
    await gameActionPromise;
  });

  it('should send a chat message', async () => {
    // Set up server-side event listener
    const chatMessagePromise = new Promise<void>((resolve) => {
      io.on('connection', (socket) => {
        socket.on(SocketEvents.SEND_MESSAGE, ({ roomId, playerId, message }) => {
          expect(roomId).toBe('test-room');
          expect(playerId).toBe('test-player');
          expect(message).toBe('Hello, world!');
          resolve();
        });
      });
    });
    
    // Connect and send chat message
    await socketClient.connect();
    socketClient.sendMessage('test-room', 'test-player', 'Hello, world!');
    
    // Wait for server to receive the event
    await chatMessagePromise;
  });

  it('should add and remove event listeners', async () => {
    // Connect to server
    await socketClient.connect();
    
    // Set up event listener
    const callback = jest.fn();
    socketClient.on('test-event', callback);
    
    // Emit event from server
    serverSocket.emit('test-event', { data: 'test' });
    
    // Wait for event to be processed
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Check that callback was called
    expect(callback).toHaveBeenCalledWith({ data: 'test' });
    
    // Remove event listener
    socketClient.off('test-event', callback);
    
    // Emit event again
    serverSocket.emit('test-event', { data: 'test2' });
    
    // Wait for event to be processed
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Check that callback was not called again
    expect(callback).toHaveBeenCalledTimes(1);
  });
});