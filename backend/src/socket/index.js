import { Server } from 'socket.io';
import { isAllowedOrigin } from '../config/index.js';
import logger from '../utils/logger.js';
import * as roomService from '../services/room.service.js';
import * as matchService from '../services/match.service.js';
import { authenticateAccessToken } from '../middleware/auth.js';

let io = null;

export function getIo() {
  return io;
}

/**
 * Attach Socket.IO to the HTTP server with JWT auth.
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    path: '/socket.io',
  });

  io.use(async (socket, next) => {
    try {
      const authorization = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        (typeof authorization === 'string'
          ? authorization.replace(/^Bearer\s+/i, '')
          : null);
      if (!token) {
        return next(new Error('AUTH_REQUIRED'));
      }
      socket.data.accessToken = token;
      socket.user = await authenticateAccessToken(token);
      return next();
    } catch {
      return next(new Error('INVALID_TOKEN'));
    }
  });

  io.use((socket, next) => {
    socket.use(async (_packet, done) => {
      try {
        socket.user = await authenticateAccessToken(socket.data.accessToken);
        done();
      } catch {
        socket.disconnect(true);
      }
    });
    next();
  });

  io.on('connection', (socket) => {
    logger.info({ userId: socket.user.id }, 'Socket connected');

    socket.on('room:join', async ({ roomId }, ack) => {
      try {
        if (!roomId) throw new Error('roomId required');
        await roomService.getRoomLobbyForParticipant(roomId, socket.user.id);
        socket.join(`room:${roomId}`);
        socket.data.roomId = roomId;
        await roomService.setParticipantConnected(roomId, socket.user.id, true);
        const updated = await roomService.getRoomLobby(roomId);
        io.to(`room:${roomId}`).emit('lobby:update', updated);
        if (typeof ack === 'function') ack({ ok: true, room: updated });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:leave', async ({ roomId }, ack) => {
      try {
        const id = roomId || socket.data.roomId;
        if (!id) return;
        socket.leave(`room:${id}`);
        const lobby = await roomService.leaveRoom(socket.user.id, id);
        if (lobby) {
          io.to(`room:${id}`).emit('lobby:update', lobby);
        } else {
          io.to(`room:${id}`).emit('lobby:closed', { roomId: id });
        }
        socket.data.roomId = null;
        if (typeof ack === 'function') ack({ ok: true });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('lobby:ready', async ({ roomId, ready }, ack) => {
      try {
        const lobby = await roomService.setReady(socket.user.id, roomId, ready);
        io.to(`room:${roomId}`).emit('lobby:update', lobby);
        if (typeof ack === 'function') ack({ ok: true, room: lobby });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('match:sync', async ({ matchId }, ack) => {
      try {
        const match = await matchService.getMatchPublic(matchId, socket.user.id);
        if (typeof ack === 'function') ack({ ok: true, match });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('auth:refresh', ({ token } = {}, ack) => {
      if (!token) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Token required' });
        return;
      }
      authenticateAccessToken(token)
        .then((user) => {
          socket.data.accessToken = token;
          socket.user = user;
          if (typeof ack === 'function') ack({ ok: true });
        })
        .catch(() => {
          if (typeof ack === 'function') ack({ ok: false, error: 'INVALID_TOKEN' });
          socket.disconnect(true);
        });
    });

    socket.on('disconnect', async () => {
      const roomId = socket.data.roomId;
      if (roomId) {
        try {
          const activeSockets = await io.in(`room:${roomId}`).fetchSockets();
          const stillConnected = activeSockets.some(
            (s) => s.id !== socket.id && s.user?.id === socket.user.id
          );
          if (!stillConnected) {
            const lobby = await roomService.setParticipantConnected(
              roomId,
              socket.user.id,
              false
            );
            if (lobby) {
              io.to(`room:${roomId}`).emit('lobby:update', lobby);
            }
          }
        } catch {
          // ignore
        }
      }
      logger.info({ userId: socket.user.id }, 'Socket disconnected');
    });
  });

  logger.info('Socket.IO initialized');
  return io;
}

/**
 * Broadcast helper used by services.
 */
export function emitToRoom(roomId, event, payload) {
  if (!io) return;
  io.to(`room:${roomId}`).emit(event, payload);
}
