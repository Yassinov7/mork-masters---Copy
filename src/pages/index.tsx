// Landing page for creating or joining rooms
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';

interface Room {
  id: string;
  name: string;
  playerCount: number;
  createdAt: string;
}

export default function Home() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Fetch available rooms
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const response = await fetch('/api/room');
        const data = await response.json();
        setAvailableRooms(data);
      } catch (error) {
        console.error('Failed to fetch rooms:', error);
        setError('Failed to fetch available rooms');
      }
    };
    
    fetchRooms();
    
    // Refresh rooms every 5 seconds
    const interval = setInterval(fetchRooms, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Create a new room
  const handleCreateRoom = async () => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerName }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Store player info in localStorage
        localStorage.setItem('playerId', data.playerId);
        localStorage.setItem('playerName', playerName);
        localStorage.setItem('roomId', data.roomId);
        
        // Redirect to room page
        router.push(`/room/${data.roomId}`);
      } else {
        setError(data.error || 'Failed to create room');
      }
    } catch (error) {
      console.error('Failed to create room:', error);
      setError('Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Join an existing room
  const handleJoinRoom = async (roomId: string) => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch(`/api/room/${roomId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerName }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Store player info in localStorage
        localStorage.setItem('playerId', data.playerId);
        localStorage.setItem('playerName', playerName);
        localStorage.setItem('roomId', data.roomId);
        
        // Redirect to room page
        router.push(`/room/${data.roomId}`);
      } else {
        setError(data.error || 'Failed to join room');
      }
    } catch (error) {
      console.error('Failed to join room:', error);
      setError('Failed to join room');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="container">
      <Head>
        <title>Mork Masters</title>
        <meta name="description" content="A multiplayer card game" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      
      <main className="flex flex-col items-center justify-center" style={{ minHeight: '100vh' }}>
        <div className="text-center mb-lg">
          <h1 className="text-primary">Mork Masters</h1>
          <p>A multiplayer card game for 4 players</p>
        </div>
        
        <div className="flex flex-col items-center gap-lg" style={{ maxWidth: '500px', width: '100%' }}>
          {/* Player name input */}
          <div className="form-group" style={{ width: '100%' }}>
            <label htmlFor="playerName" className="form-label">Your Name</label>
            <input
              type="text"
              id="playerName"
              className="form-input"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter your name"
            />
          </div>
          
          {/* Create room button */}
          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            onClick={handleCreateRoom}
            disabled={isLoading}
          >
            <Image src="/icons/create.svg" alt="Create" width={24} height={24} className="mr-sm" />
            Create New Room
          </button>
          
          {/* Available rooms */}
          <div style={{ width: '100%' }}>
            <h2>Available Rooms</h2>
            
            {availableRooms.length === 0 ? (
              <p className="text-center text-secondary">No rooms available</p>
            ) : (
              <div className="flex flex-col gap-sm" style={{ width: '100%' }}>
                {availableRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex justify-between items-center"
                    style={{
                      padding: 'var(--spacing-md)',
                      borderRadius: 'var(--border-radius-md)',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      width: '100%',
                    }}
                  >
                    <div>
                      <h3>{room.name}</h3>
                      <p className="text-secondary">Players: {room.playerCount}/4</p>
                    </div>
                    <button
                      className="btn btn-secondary"
                      onClick={() => handleJoinRoom(room.id)}
                      disabled={isLoading}
                    >
                      <Image src="/icons/join.svg" alt="Join" width={20} height={20} className="mr-sm" />
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Error message */}
          {error && (
            <p className="text-error">{error}</p>
          )}
        </div>
      </main>
      
      <footer className="text-center mt-lg">
        <p className="text-secondary">© 2025 Mork Masters</p>
      </footer>
    </div>
  );
}