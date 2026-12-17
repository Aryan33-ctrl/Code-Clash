import { Router } from 'express';
import { z } from 'zod';
import { wrapAsync } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import * as roomService from '../services/room.service.js';
import { emitToRoom } from '../socket/index.js';

const router = Router();

const createSchema = z.object({
  name: z.string().trim().max(80).optional(),
  mode: z.enum(['duel', 'ffa']).optional(),
  maxPlayers: z.number().int().min(2).max(50).optional(),
  topics: z.array(z.string()).optional(),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced', 'mixed']).optional(),
  problemCount: z.number().int().min(1).max(10).optional(),
  selectedProblemIds: z.array(z.string()).max(10).optional(),
  durationMinutes: z.number().int().min(5).max(360).optional(),
});

const joinSchema = z.object({
  code: z.string().trim().min(4).max(10),
});

router.post(
  '/',
  requireAuth,
  wrapAsync(async (req, res) => {
    const parsed = createSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const lobby = await roomService.createRoom(req.user.id, parsed.data);
    return sendSuccess(res, { room: lobby }, 201);
  })
);

router.post(
  '/join',
  requireAuth,
  wrapAsync(async (req, res) => {
    const parsed = joinSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError('Invite code required', 400, 'VALIDATION_ERROR');
    }
    const lobby = await roomService.joinRoom(req.user.id, parsed.data.code);
    emitToRoom(lobby.id, 'lobby:update', lobby);
    return sendSuccess(res, { room: lobby });
  })
);

router.get(
  '/code/:code',
  requireAuth,
  wrapAsync(async (req, res) => {
    const lobby = await roomService.getRoomByCode(req.params.code, req.user.id);
    return sendSuccess(res, { room: lobby });
  })
);

router.get(
  '/:roomId',
  requireAuth,
  wrapAsync(async (req, res) => {
    const lobby = await roomService.getRoomLobbyForParticipant(req.params.roomId, req.user.id);
    return sendSuccess(res, { room: lobby });
  })
);

router.post(
  '/:roomId/leave',
  requireAuth,
  wrapAsync(async (req, res) => {
    const lobby = await roomService.leaveRoom(req.user.id, req.params.roomId);
    if (lobby) {
      emitToRoom(req.params.roomId, 'lobby:update', lobby);
    } else {
      emitToRoom(req.params.roomId, 'lobby:closed', { roomId: req.params.roomId });
    }
    return sendSuccess(res, { room: lobby });
  })
);

router.post(
  '/:roomId/ready',
  requireAuth,
  wrapAsync(async (req, res) => {
    const ready = Boolean(req.body?.ready);
    const lobby = await roomService.setReady(req.user.id, req.params.roomId, ready);
    emitToRoom(req.params.roomId, 'lobby:update', lobby);
    return sendSuccess(res, { room: lobby });
  })
);

router.patch(
  '/:roomId/config',
  requireAuth,
  wrapAsync(async (req, res) => {
    const lobby = await roomService.updateContestConfig(
      req.user.id,
      req.params.roomId,
      req.body || {}
    );
    emitToRoom(req.params.roomId, 'lobby:update', lobby);
    return sendSuccess(res, { room: lobby });
  })
);

export default router;
