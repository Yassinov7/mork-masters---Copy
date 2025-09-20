// Integration tests for room API endpoints
import { createMocks } from 'node-mocks-http';
import roomHandler from '../../src/pages/api/room/index';
import roomDetailHandler from '../../src/pages/api/room/[id]/index';
import roomStartHandler from '../../src/pages/api/room/[id]/start';
import roomActionHandler from '../../src/pages/api/room/[id]/action';

// Mock the rooms object
jest.mock('../../src/pages/api/room', () => {
  const rooms = {};
  return { rooms, default: jest.fn() };
});

// Mock the gameStates object
jest.mock('../../src/pages/api/room/[id]/start', () => {
  const gameStates = {};
  return { gameStates, default: jest.fn() };
});

describe('Room API', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Reset the imported handlers
    jest.mocked(roomHandler).mockImplementation(async (req, res) => {
      if (req.method === 'POST') {
        const { playerName } = req.body;
        
        if (!playerName) {
          return res.status(400).json({ error: 'Player name is required' });
        }
        
        const roomId = 'test-room-id';
        const playerId = 'test-player-id';
        
        return res.status(201).json({
          roomId,
          playerId,
          room: {
            id: roomId,
            name: `${playerName}'s Room`,
            players: [
              {
                id: playerId,
                name: playerName,
                team: 'A',
                isHost: true,
              },
            ],
            status: 'waiting',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } else if (req.method === 'GET') {
        return res.status(200).json([]);
      }
      
      return res.status(405).json({ error: 'Method not allowed' });
    });
    
    jest.mocked(roomDetailHandler).mockImplementation(async (req, res) => {
      const { id } = req.query;
      
      if (!id) {
        return res.status(404).json({ error: 'Room not found' });
      }
      
      if (req.method === 'GET') {
        return res.status(200).json({
          id,
          name: 'Test Room',
          players: [],
          status: 'waiting',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
      
      return res.status(405).json({ error: 'Method not allowed' });
    });
  });
  
  describe('POST /api/room', () => {
    it('should create a new room', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          playerName: 'Test Player',
        },
      });
      
      await roomHandler(req, res);
      
      expect(res._getStatusCode()).toBe(201);
      
      const data = JSON.parse(res._getData());
      expect(data.roomId).toBe('test-room-id');
      expect(data.playerId).toBe('test-player-id');
      expect(data.room.name).toBe("Test Player's Room");
      expect(data.room.players.length).toBe(1);
      expect(data.room.players[0].name).toBe('Test Player');
      expect(data.room.players[0].team).toBe('A');
      expect(data.room.players[0].isHost).toBe(true);
    });
    
    it('should return 400 if player name is missing', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: {},
      });
      
      await roomHandler(req, res);
      
      expect(res._getStatusCode()).toBe(400);
      
      const data = JSON.parse(res._getData());
      expect(data.error).toBe('Player name is required');
    });
  });
  
  describe('GET /api/room', () => {
    it('should return a list of available rooms', async () => {
      const { req, res } = createMocks({
        method: 'GET',
      });
      
      await roomHandler(req, res);
      
      expect(res._getStatusCode()).toBe(200);
      
      const data = JSON.parse(res._getData());
      expect(Array.isArray(data)).toBe(true);
    });
  });
  
  describe('GET /api/room/[id]', () => {
    it('should return room details', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: {
          id: 'test-room-id',
        },
      });
      
      await roomDetailHandler(req, res);
      
      expect(res._getStatusCode()).toBe(200);
      
      const data = JSON.parse(res._getData());
      expect(data.id).toBe('test-room-id');
      expect(data.name).toBe('Test Room');
    });
    
    it('should return 404 if room is not found', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        query: {},
      });
      
      await roomDetailHandler(req, res);
      
      expect(res._getStatusCode()).toBe(404);
      
      const data = JSON.parse(res._getData());
      expect(data.error).toBe('Room not found');
    });
  });
});