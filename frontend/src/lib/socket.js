import { io } from 'socket.io-client';
import { getAccessToken } from './api';

let socket = null;

/**
 * Get or create singleton authenticated Socket.IO client.
 * Reuses existing instance even while connecting to prevent duplicate listeners/leaks.
 */
export function getSocket() {
  if (socket) {
    return socket;
  }

  const socketUrl = import.meta.env.DEV ? '/' : import.meta.env.VITE_API_URL || '/';
  socket = io(socketUrl, {
    path: '/socket.io',
    autoConnect: false,
    auth: (cb) => cb({ token: getAccessToken() }),
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  return socket;
}

export function connectSocket() {
  const s = getSocket();
  const token = getAccessToken();
  if (!token) return s;
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
