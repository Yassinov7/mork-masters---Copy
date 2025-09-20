// Socket.IO client utility for the frontend
import { io, Socket } from 'socket.io-client';
import { GameAction } from './types';

// Custom error class for socket connection issues
export class SocketConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SocketConnectionError';
  }
}

// Socket.IO events
export const SocketEvents = {
  // Connection events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  
  // Room events
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  
  // Game events
  GAME_ACTION: 'game_action',
  GAME_UPDATE: 'game_update',
  
  // Chat events
  SEND_MESSAGE: 'send_message',
  RECEIVE_MESSAGE: 'receive_message',
  
  // Error events
  ERROR: 'error',
};

class SocketClient {
  private socket: Socket | null = null;
  private serverUrl: string;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000; // Start with 1 second delay
  private isConnecting: boolean = false;
  private connectionPromise: Promise<Socket> | null = null;
  private errorHandlers: Array<(error: Error) => void> = [];
  
  constructor() {
    // Use environment variable for server URL or default to localhost
    this.serverUrl = typeof window !== 'undefined' 
      ? (process.env.NEXT_PUBLIC_SOCKET_SERVER_URL || 'http://localhost:3001')
      : 'http://localhost:3001';
  }
  
  // Connect to the Socket.IO server
  connect(): Promise<Socket> {
    // If already connecting, return the existing promise
    if (this.connectionPromise) {
      return this.connectionPromise;
    }
    
    // If already connected, return the socket
    if (this.socket?.connected) {
      return Promise.resolve(this.socket);
    }
    
    this.isConnecting = true;
    
    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        // Close existing socket if any
        if (this.socket) {
          this.socket.close();
          this.socket = null;
        }
        
        // Connect with options
        this.socket = io(this.serverUrl, {
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: this.reconnectDelay,
          timeout: 10000, // 10 seconds connection timeout
          autoConnect: true,
          forceNew: true,
        });
        
        this.socket.on(SocketEvents.CONNECT, () => {
          console.log('Connected to Socket.IO server');
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.connectionPromise = null;
          resolve(this.socket as Socket);
        });
        
        this.socket.on('connect_error', (error) => {
          console.error('Socket.IO connection error:', error);
          this.reconnectAttempts++;
          
          // Notify error handlers
          this.notifyErrorHandlers(new SocketConnectionError(`Connection error: ${error.message}`));
          
          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            this.isConnecting = false;
            this.connectionPromise = null;
            reject(new SocketConnectionError(`Failed to connect after ${this.maxReconnectAttempts} attempts: ${error.message}`));
          }
        });
        
        this.socket.on('reconnect_failed', () => {
          this.isConnecting = false;
          this.connectionPromise = null;
          reject(new SocketConnectionError('Socket.IO reconnection failed'));
        });
        
        this.socket.on('reconnect', (attemptNumber: number) => {
          console.log(`Reconnected to Socket.IO server after ${attemptNumber} attempts`);
        });
        
        this.socket.on(SocketEvents.ERROR, (error: Error | string | unknown) => {
          const errorMessage = typeof error === 'string' ? error : error instanceof Error ? error.message : 'Unknown socket error';
          console.error('Socket.IO error:', errorMessage);
          
          // Notify error handlers
          this.notifyErrorHandlers(new SocketConnectionError(`Socket error: ${errorMessage}`));
        });
        
        this.socket.on(SocketEvents.DISCONNECT, (reason: string) => {
          console.log(`Disconnected from Socket.IO server: ${reason}`);
          
          if (reason === 'io server disconnect') {
            // The server has forcefully disconnected the socket
            console.log('Attempting to reconnect...');
            this.socket?.connect();
          }
        });
      } catch (error) {
        this.isConnecting = false;
        this.connectionPromise = null;
        console.error('Failed to connect to Socket.IO server:', error);
        reject(new SocketConnectionError(`Failed to initialize socket: ${(error as Error).message}`));
      }
    });
    
    return this.connectionPromise;
  }
  
  // Disconnect from the Socket.IO server
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnecting = false;
      this.connectionPromise = null;
      console.log('Disconnected from Socket.IO server');
    }
  }
  
  // Join a room
  joinRoom(roomId: string, playerId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!roomId || !playerId) {
        reject(new SocketConnectionError('Room ID and Player ID are required'));
        return;
      }
      
      this.ensureConnection()
        .then(() => {
          this.socket!.emit(SocketEvents.JOIN_ROOM, { roomId, playerId });
          resolve();
        })
        .catch(reject);
    });
  }
  
  // Leave a room
  leaveRoom(roomId: string, playerId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!roomId || !playerId) {
        reject(new SocketConnectionError('Room ID and Player ID are required'));
        return;
      }
      
      this.ensureConnection()
        .then(() => {
          this.socket!.emit(SocketEvents.LEAVE_ROOM, { roomId, playerId });
          resolve();
        })
        .catch(reject);
    });
  }
  
  // Send a game action
  sendGameAction(roomId: string, action: GameAction): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!roomId || !action) {
        reject(new SocketConnectionError('Room ID and action are required'));
        return;
      }
      
      this.ensureConnection()
        .then(() => {
          this.socket!.emit(SocketEvents.GAME_ACTION, { roomId, action });
          resolve();
        })
        .catch(reject);
    });
  }
  
  // Send a chat message
  sendMessage(roomId: string, playerId: string, message: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!roomId || !playerId || !message) {
        reject(new SocketConnectionError('Room ID, Player ID, and message are required'));
        return;
      }
      
      this.ensureConnection()
        .then(() => {
          this.socket!.emit(SocketEvents.SEND_MESSAGE, { roomId, playerId, message });
          resolve();
        })
        .catch(reject);
    });
  }
  
  // Add event listener
  on<T = unknown>(event: string, callback: (...args: T[]) => void): void {
    this.ensureConnection()
      .then(() => {
        this.socket!.on(event, callback);
      })
      .catch(error => {
        console.error(`Failed to add listener for event ${event}:`, error);
      });
  }
  
  // Remove event listener
  off<T = unknown>(event: string, callback?: (...args: T[]) => void): void {
    if (!this.socket) {
      console.error('Socket not connected');
      return;
    }
    
    this.socket.off(event, callback);
  }
  
  // Get socket ID
  getSocketId(): string | null | undefined {
    return this.socket ? this.socket.id : null;
  }
  
  // Check if socket is connected
  isConnected(): boolean {
    return this.socket ? this.socket.connected : false;
  }
  
  // Add error handler
  addErrorHandler(handler: (error: Error) => void): void {
    this.errorHandlers.push(handler);
  }
  
  // Remove error handler
  removeErrorHandler(handler: (error: Error) => void): void {
    const index = this.errorHandlers.indexOf(handler);
    if (index !== -1) {
      this.errorHandlers.splice(index, 1);
    }
  }
  
  // Notify all error handlers
  private notifyErrorHandlers(error: Error): void {
    for (const handler of this.errorHandlers) {
      try {
        handler(error);
      } catch (e) {
        console.error('Error in socket error handler:', e);
      }
    }
  }
  
  // Helper method to ensure connection
  private async ensureConnection(): Promise<boolean> {
    if (!this.socket) {
      console.log('Socket not connected. Attempting to connect...');
      await this.connect();
      return true;
    }
    
    if (!this.socket.connected) {
      console.warn('Socket disconnected. Attempting to reconnect...');
      this.socket.connect();
      
      // Wait for connection or timeout
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new SocketConnectionError('Connection timeout'));
        }, 5000);
        
        this.socket!.once(SocketEvents.CONNECT, () => {
          clearTimeout(timeout);
          resolve(true);
        });
      });
    }
    
    return true;
  }
}

// Create a singleton instance
const socketClient = new SocketClient();

// Handle browser environment for SSR
if (typeof window !== 'undefined') {
  // Add window unload event to disconnect socket
  window.addEventListener('beforeunload', () => {
    socketClient.disconnect();
  });
}

export default socketClient;