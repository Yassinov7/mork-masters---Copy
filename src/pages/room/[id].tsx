// Room page for game play
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import GameBoard from '../../components/GameBoard';
import socketClient, { SocketEvents } from '../../../lib/socketClient';
import { Room, GameState, Player } from '../../../lib/types';

export default function RoomPage() {
  const router = useRouter();
  const { id: roomId } = router.query;
  
  const [room, setRoom] = useState<Room | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Load player info from localStorage
  useEffect(() => {
    const storedPlayerId = localStorage.getItem('playerId');
    const storedPlayerName = localStorage.getItem('playerName');
    const storedRoomId = localStorage.getItem('roomId');
    
    if (storedPlayerId && storedPlayerName) {
      setPlayerId(storedPlayerId);
      setPlayerName(storedPlayerName);
    }
    
    // Redirect if room ID doesn't match
    if (roomId && storedRoomId && roomId !== storedRoomId) {
      router.push(`/room/${storedRoomId}`);
    }
  }, [roomId, router]);
  
  // Fetch room details
  useEffect(() => {
    if (!roomId || !playerId) return;
    
    const fetchRoomDetails = async () => {
      setIsLoading(true);
      setError('');
      
      try {
        const response = await fetch(`/api/room/${roomId}`);
        const data = await response.json();
        
        if (response.ok) {
          setRoom(data);
          
          // Join room via Socket.IO
          socketClient.joinRoom(roomId as string, playerId);
          
          // Listen for player joined/left events
          socketClient.on(SocketEvents.PLAYER_JOINED, ({ room: updatedRoom }) => {
            setRoom(updatedRoom);
          });
          
          socketClient.on(SocketEvents.PLAYER_LEFT, ({ room: updatedRoom }) => {
            setRoom(updatedRoom);
          });
        } else {
          setError(data.error || 'Failed to fetch room details');
        }
      } catch (error) {
        console.error('Failed to fetch room details:', error);
        setError('Failed to fetch room details');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchRoomDetails();
    
    return () => {
      // Leave room when component unmounts
      if (roomId && playerId) {
        socketClient.leaveRoom(roomId as string, playerId);
      }
      
      // Remove event listeners
      socketClient.off(SocketEvents.PLAYER_JOINED);
      socketClient.off(SocketEvents.PLAYER_LEFT);
    };
  }, [roomId, playerId]);
  
  // Start the game
  const handleStartGame = async () => {
    if (!roomId || !playerId || !room) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch(`/api/room/${roomId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerId }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setGameState(data.gameState);
      } else {
        setError(data.error || 'Failed to start game');
      }
    } catch (error) {
      console.error('Failed to start game:', error);
      setError('Failed to start game');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Leave the room
  const handleLeaveRoom = async () => {
    if (!roomId || !playerId) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch(`/api/room/${roomId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerId }),
      });
      
      if (response.ok) {
        // Clear localStorage
        localStorage.removeItem('playerId');
        localStorage.removeItem('playerName');
        localStorage.removeItem('roomId');
        
        // Redirect to home page
        router.push('/');
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to leave room');
      }
    } catch (error) {
      console.error('Failed to leave room:', error);
      setError('Failed to leave room');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Switch team
  const handleSwitchTeam = async () => {
    if (!roomId || !playerId || !room) return;
    
    // Find current player
    const player = room.players.find(p => p.id === playerId);
    if (!player) return;
    
    // Determine new team
    const newTeam = player.team === 'A' ? 'B' : 'A';
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch(`/api/room/${roomId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ playerId, team: newTeam }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setRoom(data);
      } else {
        setError(data.error || 'Failed to switch team');
      }
    } catch (error) {
      console.error('Failed to switch team:', error);
      setError('Failed to switch team');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Render loading state
  if (isLoading && !room) {
    return (
      <div className="container">
        <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh' }}>
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }
  
  // Render error state
  if (error && !room) {
    return (
      <div className="container">
        <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh' }}>
          <h2 className="text-error">{error}</h2>
          <button className="btn btn-primary mt-md" onClick={() => router.push('/')}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }
  
  // Render waiting room
  if (room && room.status === 'waiting') {
    return (
      <div className="container">
        <Head>
          <title>Waiting Room - Mork Masters</title>
          <meta name="description" content="Waiting room for Mork Masters game" />
          <link rel="icon" href="/favicon.ico" />
        </Head>
        
        <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh' }}>
          <h1 className="text-primary">{room.name}</h1>
          <p className="mb-lg">Room Code: <strong>{roomId}</strong></p>
          
          <div className="players-list mb-lg">
            <h2>Players ({room.players.length}/4)</h2>
            
            <div className="flex flex-col gap-sm">
              {room.players.map((player) => (
                <div
                  key={player.id}
                  className="flex justify-between items-center"
                  style={{
                    padding: 'var(--spacing-md)',
                    borderRadius: 'var(--border-radius-md)',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    width: '100%',
                  }}
                >
                  <div>
                    <h3>{player.name} {player.isHost && '(Host)'}</h3>
                    <p className={`text-team-${player.team.toLowerCase()}`}>Team {player.team}</p>
                  </div>
                  
                  {player.id === playerId && !player.isHost && (
                    <button className="btn btn-outline" onClick={handleSwitchTeam}>
                      Switch Team
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="flex gap-md">
            {playerId && room.players.find(p => p.id === playerId)?.isHost && (
              <button
                className="btn btn-primary"
                onClick={handleStartGame}
                disabled={room.players.length !== 4}
              >
                Start Game
              </button>
            )}
            
            <button className="btn btn-outline" onClick={handleLeaveRoom}>
              Leave Room
            </button>
          </div>
          
          {room.players.length !== 4 && (
            <p className="text-secondary mt-md">
              Waiting for {4 - room.players.length} more player{room.players.length === 3 ? '' : 's'}...
            </p>
          )}
          
          {error && (
            <p className="text-error mt-md">{error}</p>
          )}
        </div>
      </div>
    );
  }
  
  // Render game board
  if (room && gameState && playerId) {
    return (
      <div className="container">
        <Head>
          <title>Playing - Mork Masters</title>
          <meta name="description" content="Playing Mork Masters game" />
          <link rel="icon" href="/favicon.ico" />
        </Head>
        
        <GameBoard
          roomId={roomId as string}
          playerId={playerId}
          initialGameState={gameState}
          players={room.players}
        />
      </div>
    );
  }
  
  // Fallback
  return (
    <div className="container">
      <div className="flex flex-col items-center justify-center" style={{ minHeight: '100vh' }}>
        <h2>Something went wrong</h2>
        <button className="btn btn-primary mt-md" onClick={() => router.push('/')}>
          Back to Home
        </button>
      </div>
    </div>
  );
}