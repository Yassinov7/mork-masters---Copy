// API route for room creation
import { NextApiRequest, NextApiResponse } from 'next';
import { v4 as uuidv4 } from 'uuid';
import { Room, Player } from '../../../../lib/types';

// In-memory storage for rooms (replace with database in production)
const rooms: Record<string, Room> = {};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    // Create a new room
    const { playerName } = req.body;
    
    if (!playerName) {
      return res.status(400).json({ error: 'Player name is required' });
    }
    
    const roomId = uuidv4();
    const playerId = uuidv4();
    
    const player: Player = {
      id: playerId,
      name: playerName,
      team: 'A', // Default team
      isHost: true,
    };
    
    const room: Room = {
      id: roomId,
      name: `${playerName}'s Room`,
      players: [player],
      status: 'waiting',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    rooms[roomId] = room;
    
    return res.status(201).json({
      roomId,
      playerId,
      room,
    });
  } else if (req.method === 'GET') {
    // List all available rooms
    const availableRooms = Object.values(rooms)
      .filter(room => room.status === 'waiting')
      .map(room => ({
        id: room.id,
        name: room.name,
        playerCount: room.players.length,
        createdAt: room.createdAt,
      }));
    
    return res.status(200).json(availableRooms);
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}

// Export rooms for other API routes to use
export { rooms };