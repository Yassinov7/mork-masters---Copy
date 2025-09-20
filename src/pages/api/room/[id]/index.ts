// API route for room details and joining
import { NextApiRequest, NextApiResponse } from 'next';
import { v4 as uuidv4 } from 'uuid';
import { Player } from '../../../../../lib/types';
import { rooms } from '../index';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const roomId = Array.isArray(id) ? id[0] : id;
  
  if (!roomId || !rooms[roomId]) {
    return res.status(404).json({ error: 'Room not found' });
  }
  
  const room = rooms[roomId];
  
  if (req.method === 'GET') {
    // Get room details
    return res.status(200).json(room);
  } else if (req.method === 'POST') {
    // Join room
    const { playerName, team } = req.body;
    
    if (!playerName) {
      return res.status(400).json({ error: 'Player name is required' });
    }
    
    if (room.status !== 'waiting') {
      return res.status(400).json({ error: 'Game has already started' });
    }
    
    if (room.players.length >= 4) {
      return res.status(400).json({ error: 'Room is full' });
    }
    
    // Determine team based on current players
    const assignedTeam = team || (room.players.filter(p => p.team === 'A').length < 2 ? 'A' : 'B');
    
    const playerId = uuidv4();
    const player: Player = {
      id: playerId,
      name: playerName,
      team: assignedTeam as 'A' | 'B',
      isHost: false,
    };
    
    room.players.push(player);
    room.updatedAt = new Date();
    
    return res.status(200).json({
      roomId,
      playerId,
      room,
    });
  } else if (req.method === 'PUT') {
    // Update room settings (only host can do this)
    const { playerId } = req.body;
    
    const player = room.players.find(p => p.id === playerId);
    
    if (!player || !player.isHost) {
      return res.status(403).json({ error: 'Only the host can update room settings' });
    }
    
    // Update room settings here
    // For example: room.name = req.body.name;
    
    room.updatedAt = new Date();
    
    return res.status(200).json(room);
  } else if (req.method === 'DELETE') {
    // Leave room
    const { playerId } = req.body;
    
    if (!playerId) {
      return res.status(400).json({ error: 'Player ID is required' });
    }
    
    const playerIndex = room.players.findIndex(p => p.id === playerId);
    
    if (playerIndex === -1) {
      return res.status(404).json({ error: 'Player not found in this room' });
    }
    
    const player = room.players[playerIndex];
    
    // Remove player from room
    room.players.splice(playerIndex, 1);
    
    // If the host leaves, assign a new host
    if (player.isHost && room.players.length > 0) {
      room.players[0].isHost = true;
    }
    
    // If no players left, delete the room
    if (room.players.length === 0) {
      delete rooms[roomId];
      return res.status(200).json({ message: 'Room deleted' });
    }
    
    room.updatedAt = new Date();
    
    return res.status(200).json(room);
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}