// Next.js App component with global styles
import { AppProps } from 'next/app';
import { useEffect } from 'react';
import socketClient from '../../lib/socketClient';
import '../styles/globals.css';
import '../styles/card.css';
import '../styles/game-board.css';

function MyApp({ Component, pageProps }: AppProps) {
  // Connect to Socket.IO server on app initialization
  useEffect(() => {
    const connectSocket = async () => {
      try {
        await socketClient.connect();
        console.log('Socket connected successfully');
      } catch (error) {
        console.error('Failed to connect to socket:', error);
      }
    };
    
    connectSocket();
    
    // Disconnect socket on unmount
    return () => {
      socketClient.disconnect();
    };
  }, []);
  
  return <Component {...pageProps} />;
}

export default MyApp;