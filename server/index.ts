// WebSocket server for real-time communication
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { rooms } from '../src/pages/api/room';
import { gameStates } from '../src/pages/api/room/[id]/start';

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Socket.IO event handlers
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  
  // Join a room
  socket.on('join_room', ({ roomId, playerId }) => {
    socket.join(roomId);
    console.log(`Player ${playerId} joined room ${roomId}`);
    
    // Notify others in the room
    socket.to(roomId).emit('player_joined', {
      playerId,
      room: rooms[roomId],
    });
  });
  
  // Leave a room
  socket.on('leave_room', ({ roomId, playerId }) => {
    socket.leave(roomId);
    console.log(`Player ${playerId} left room ${roomId}`);
    
    // Notify others in the room
    socket.to(roomId).emit('player_left', {
      playerId,
      room: rooms[roomId],
    });
  });
  
  // Game actions
  socket.on('game_action', ({ roomId, action }) => {
    console.log(`Game action in room ${roomId}:`, action.type);
    
    // Process action (this would normally be handled by the API)
    // For simplicity, we're just broadcasting the action to all players in the room
    socket.to(roomId).emit('game_update', {
      action,
      gameState: gameStates[roomId],
    });
  });
  
  // Chat message
  socket.on('send_message', ({ roomId, playerId, message }) => {
    console.log(`Message in room ${roomId} from ${playerId}: ${message}`);
    
    // Broadcast message to all players in the room
    io.to(roomId).emit('receive_message', {
      playerId,
      message,
      timestamp: new Date(),
    });
  });
  
  // Disconnect
  socket.on('disconnect', () => {
    console.log('A user disconnected:', socket.id);
  });
});

// Start the server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`WebSocket server running on port ${PORT}`);
});

// Export for Next.js API routes to use
export { io };