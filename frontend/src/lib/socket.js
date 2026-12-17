import { io } from 'socket.io-client';
import { getAccessToken } from './api';

let socket = null;

/**
 * Get or create singleton authenticated Socket.IO client.
 * Reuses existing instance even while connecting to prevent duplicate listeners/leaks.
 */
export function getSocket() {
  const token = getAccessToken();
  if (socket) {
    socket.auth = { token };
    return socket;
  }

  socket = io('/', {
    path: '/socket.io',
    autoConnect: false,
    auth: { token },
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
  s.auth = { token };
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
