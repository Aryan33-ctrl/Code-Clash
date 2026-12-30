import Room from '../models/Room.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { normalizeTopics } from '../data/topicsCatalog.js';

const DEFAULT_ROOM_TTL_HOURS = 6;

/**
 * Create a private room with the caller as host.
 */
export async function createRoom(userId, options = {}) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const activeRoom = await Room.findOne({
    host: user._id,
    status: { $in: ['lobby', 'starting', 'in_match'] },
  }).select('_id');
  if (activeRoom) {
    throw new AppError('Leave your current room before creating another one', 409, 'ROOM_ALREADY_ACTIVE');
  }

  const mode = options.mode === 'ffa' ? 'ffa' : 'duel';
  const maxPlayers = mode === 'duel' ? 2 : Math.min(Math.max(options.maxPlayers || 4, 3), 50);
  const name = (options.name || `${user.displayName}'s Room`).slice(0, 80);

  let code;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    code = Room.generateCode();
     
    const exists = await Room.exists({ code });
    if (!exists) break;
  }

  const expiresAt = new Date(Date.now() + DEFAULT_ROOM_TTL_HOURS * 60 * 60 * 1000);

  let room;
  try {
    room = await Room.create({
      code,
      name,
      host: user._id,
      activeHost: user._id,
      mode,
      maxPlayers,
      status: 'lobby',
      participants: [
        {
          user: user._id,
          displayName: user.displayName,
          username: user.username,
          role: 'host',
          ready: false,
          connected: true,
          joinedAt: new Date(),
        },
      ],
      contestConfig: {
        topics: normalizeTopics(options.topics),
        difficulty: options.difficulty || 'mixed',
        problemCount:
          Array.isArray(options.selectedProblemIds) && options.selectedProblemIds.length > 0
            ? Math.min(10, options.selectedProblemIds.length)
            : Math.min(10, Math.max(1, options.problemCount || 1)),
        selectedProblemIds: Array.isArray(options.selectedProblemIds)
          ? options.selectedProblemIds
          : [],
        durationMinutes: Math.min(360, Math.max(5, options.durationMinutes || 30)),
        languages: options.languages || ['python', 'javascript', 'cpp', 'java'],
      },
      expiresAt,
      isPrivate: true,
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.activeHost) {
      throw new AppError(
        'Leave your current room before creating another one',
        409,
        'ROOM_ALREADY_ACTIVE'
      );
    }
    throw err;
  }

  return room.toLobbyState();
}

/**
 * Join a room by invite code.
 */
export async function joinRoom(userId, code) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const room = await Room.findOne({ code: code.toUpperCase().trim() });
  if (!room || room.status === 'expired') {
    throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  }
  if (room.status === 'finished') {
    throw new AppError('Room match already finished', 400, 'ROOM_FINISHED');
  }
  if (['starting', 'in_match'].includes(room.status)) {
    // Allow rejoin if already a participant
    const existing = room.participants.find((p) => p.user.equals(userId));
    if (!existing) {
      throw new AppError('Match already in progress', 400, 'MATCH_IN_PROGRESS');
    }
    existing.connected = true;
    await room.save();
    return room.toLobbyState();
  }

  const already = room.participants.find((p) => p.user.equals(userId));
  if (already) {
    already.connected = true;
    await room.save();
    return room.toLobbyState();
  }

  if (room.participants.length >= room.maxPlayers) {
    throw new AppError('Room is full', 400, 'ROOM_FULL');
  }

  room.participants.push({
    user: user._id,
    displayName: user.displayName,
    username: user.username,
    role: 'player',
    ready: false,
    connected: true,
    joinedAt: new Date(),
  });
  await room.save();
  return room.toLobbyState();
}

/**
 * Leave a room. If the host leaves the lobby, close it for everyone.
 */
export async function leaveRoom(userId, roomId) {
  const room = await Room.findById(roomId);
  if (!room) throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');

  const idx = room.participants.findIndex((p) => p.user.equals(userId));
  if (idx === -1) {
    throw new AppError('Not in this room', 403, 'NOT_IN_ROOM');
  }

  const wasHost = room.participants[idx].role === 'host';
  if (wasHost && room.status === 'lobby') {
    room.status = 'expired';
    room.activeHost = undefined;
    room.participants = [];
    await room.save();
    return null;
  }

  room.participants.splice(idx, 1);

  if (room.participants.length === 0) {
    room.status = 'expired';
    room.activeHost = undefined;
    await room.save();
    return null;
  }

  // Reset ready flags when someone leaves
  if (room.status === 'lobby') {
    room.participants.forEach((p) => {
      p.ready = false;
    });
  }

  await room.save();
  return room.toLobbyState();
}

/**
 * Toggle ready state for a participant.
 */
export async function setReady(userId, roomId, ready) {
  const room = await Room.findById(roomId);
  if (!room) throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  if (room.status !== 'lobby') {
    throw new AppError('Room is not in lobby', 400, 'INVALID_ROOM_STATE');
  }

  const participant = room.participants.find((p) => p.user.equals(userId));
  if (!participant) throw new AppError('Not in this room', 403, 'NOT_IN_ROOM');

  participant.ready = Boolean(ready);
  await room.save();
  return room.toLobbyState();
}

/**
 * Update contest config (host only, lobby only).
 */
export async function updateContestConfig(userId, roomId, configUpdate) {
  const room = await Room.findById(roomId);
  if (!room) throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  if (!room.host.equals(userId)) throw new AppError('Only host can update config', 403, 'NOT_HOST');
  if (room.status !== 'lobby') throw new AppError('Room is not in lobby', 400, 'INVALID_ROOM_STATE');

  const cfg = room.contestConfig;
  if (configUpdate.topics) cfg.topics = normalizeTopics(configUpdate.topics);
  if (configUpdate.difficulty) cfg.difficulty = configUpdate.difficulty;
  if (Array.isArray(configUpdate.selectedProblemIds)) {
    cfg.selectedProblemIds = configUpdate.selectedProblemIds;
    if (configUpdate.selectedProblemIds.length > 0) {
      cfg.problemCount = Math.min(10, configUpdate.selectedProblemIds.length);
    }
  }
  if (configUpdate.problemCount) {
    cfg.problemCount = Math.min(10, Math.max(1, configUpdate.problemCount));
  }
  if (configUpdate.durationMinutes) {
    cfg.durationMinutes = Math.min(360, Math.max(5, configUpdate.durationMinutes));
  }
  if (configUpdate.languages) cfg.languages = configUpdate.languages;

  // Changing config resets ready flags
  room.participants.forEach((p) => {
    p.ready = false;
  });

  await room.save();
  return room.toLobbyState();
}

/**
 * Get lobby state.
 */
export async function getRoomLobby(roomId) {
  const room = await Room.findById(roomId);
  if (!room || room.status === 'expired') {
    throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  }
  return room.toLobbyState();
}

/**
 * Get lobby state only for a current room participant.
 */
export async function getRoomLobbyForParticipant(roomId, userId) {
  const room = await Room.findById(roomId);
  if (!room || room.status === 'expired') {
    throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  }
  if (!room.participants.some((participant) => participant.user.equals(userId))) {
    throw new AppError('Not in this room', 403, 'NOT_IN_ROOM');
  }
  return room.toLobbyState();
}

/**
 * Get room by invite code.
 */
export async function getRoomByCode(code, userId) {
  const room = await Room.findOne({ code: code.toUpperCase().trim() });
  if (!room || room.status === 'expired') {
    throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  }
  if (!room.participants.some((participant) => participant.user.equals(userId))) {
    throw new AppError('Not in this room', 403, 'NOT_IN_ROOM');
  }
  return room.toLobbyState();
}

/**
 * Mark participant connection state.
 */
export async function setParticipantConnected(roomId, userId, connected) {
  const room = await Room.findById(roomId);
  if (!room) return null;
  const p = room.participants.find((x) => x.user.equals(userId));
  if (!p) return room.toLobbyState();
  p.connected = connected;
  await room.save();
  return room.toLobbyState();
}

/**
 * Ensure user is host.
 */
export async function assertHost(roomId, userId) {
  const room = await Room.findById(roomId);
  if (!room) throw new AppError('Room not found', 404, 'ROOM_NOT_FOUND');
  if (!room.host.equals(userId)) throw new AppError('Only host can do this', 403, 'NOT_HOST');
  return room;
}

/**
 * Ensure all non-host players are ready and min players present.
 */
export function canStartMatch(room) {
  if (room.status !== 'lobby') return { ok: false, reason: 'Not in lobby' };
  if (room.participants.length < 2) return { ok: false, reason: 'Need at least 2 players' };
  const notReady = room.participants.filter((p) => p.role !== 'host' && !p.ready);
  // Host does not need ready; all players must be ready
  const players = room.participants.filter((p) => p.role === 'player');
  if (players.length > 0 && players.some((p) => !p.ready)) {
    return { ok: false, reason: 'Not all players are ready' };
  }
  // If only hosts somehow — require everyone ready including host for duel
  if (room.participants.every((p) => p.role === 'host') === false) {
    // ok path
  }
  // Require every participant ready (including host) for clarity
  if (!room.participants.every((p) => p.ready || p.role === 'host')) {
    // host can start without own ready if all others ready
    if (notReady.length > 0) return { ok: false, reason: 'Not all players are ready' };
  }
  return { ok: true };
}
