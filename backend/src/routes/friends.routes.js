import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import AppError from '../utils/AppError.js';
import { wrapAsync } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import Friendship from '../models/Friendship.js';
import User from '../models/User.js';

const router = Router();
const populatedFields =
  'username displayName avatarUrl rating xp level currentStreak role isActive';

function getPair(userId, otherUserId) {
  return userId < otherUserId
    ? { userA: userId, userB: otherUserId }
    : { userA: otherUserId, userB: userId };
}

function toFriendProfile(user) {
  if (!user || !user.isActive) return null;
  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    rating: user.rating,
    xp: user.xp,
    level: user.level,
    currentStreak: user.currentStreak,
  };
}

function parseUserId(value) {
  if (!/^[a-f\d]{24}$/i.test(value || '')) {
    throw new AppError('Invalid user or request ID', 400, 'VALIDATION_ERROR');
  }
  return value;
}

router.use(requireAuth);

router.get(
  '/',
  wrapAsync(async (req, res) => {
    const userId = req.user.id;
    const relationships = await Friendship.find({
      $or: [{ userA: userId }, { userB: userId }],
    })
      .populate('userA userB', populatedFields)
      .sort({ createdAt: -1 });

    const friends = [];
    const incomingRequests = [];
    const outgoingRequests = [];

    for (const relationship of relationships) {
      const currentIsRequester = relationship.requestedBy.toString() === userId;
      const otherUser =
        relationship.userA?._id.toString() === userId
          ? relationship.userB
          : relationship.userA;
      const profile = toFriendProfile(otherUser);
      if (!profile) continue;

      if (relationship.status === 'accepted') {
        friends.push(profile);
      } else {
        const request = {
          id: relationship._id.toString(),
          user: profile,
          createdAt: relationship.createdAt,
        };
        (currentIsRequester ? outgoingRequests : incomingRequests).push(
          request,
        );
      }
    }

    friends.sort((a, b) => b.rating - a.rating || b.xp - a.xp);
    return sendSuccess(res, { friends, incomingRequests, outgoingRequests });
  }),
);

router.get(
  '/leaderboard',
  wrapAsync(async (req, res) => {
    const relationships = await Friendship.find({
      status: 'accepted',
      $or: [{ userA: req.user.id }, { userB: req.user.id }],
    }).select('userA userB');

    const friendIds = relationships.map((relationship) =>
      relationship.userA.toString() === req.user.id
        ? relationship.userB
        : relationship.userA,
    );
    const sortBy =
      req.query.sort === 'xp' ? { xp: -1, rating: -1 } : { rating: -1, xp: -1 };
    const players = await User.find({
      _id: { $in: [...friendIds, req.user.id] },
      isActive: true,
      emailVerified: true,
    }).sort(sortBy);
    const rankedPlayers = players.map((player, index) => ({
      rank: index + 1,
      ...player.toPublicProfile(),
    }));

    return sendSuccess(res, {
      players: rankedPlayers,
      myRank:
        rankedPlayers.find((player) => player.id === req.user.id)?.rank ?? null,
    });
  }),
);

router.post(
  '/requests',
  wrapAsync(async (req, res) => {
    const hasUserId = req.body?.userId !== undefined;
    const hasUsername = req.body?.username !== undefined;
    if (hasUserId === hasUsername) {
      throw new AppError('Provide a user ID or username', 400, 'VALIDATION_ERROR');
    }

    let target;
    if (hasUserId) {
      const targetId = req.body.userId;
      if (typeof targetId !== 'string' || !/^[a-f\d]{24}$/i.test(targetId)) {
        throw new AppError('Enter a valid user ID', 400, 'VALIDATION_ERROR');
      }
      target = await User.findOne({ _id: targetId, isActive: true }).select('_id');
    } else {
      const username =
        typeof req.body.username === 'string'
          ? req.body.username.trim().toLowerCase()
          : '';
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        throw new AppError('Enter a valid username', 400, 'VALIDATION_ERROR');
      }
      target = await User.findOne({ username, isActive: true }).select('_id');
    }

    if (!target) {
      throw new AppError(
        'No active account found',
        404,
        'USER_NOT_FOUND',
      );
    }
    if (target._id.toString() === req.user.id) {
      throw new AppError(
        'You cannot send a friend request to yourself',
        400,
        'SELF_REQUEST',
      );
    }

    const pair = getPair(req.user.id, target._id.toString());
    const existing = await Friendship.findOne(pair);
    if (existing?.status === 'accepted') {
      throw new AppError('You are already friends', 409, 'ALREADY_FRIENDS');
    }
    if (existing) {
      throw new AppError(
        existing.requestedBy.toString() === req.user.id
          ? 'A friend request is already pending'
          : 'This user has already sent you a request. Accept it below.',
        409,
        'REQUEST_ALREADY_EXISTS',
      );
    }

    try {
      const relationship = await Friendship.create({
        ...pair,
        requestedBy: req.user.id,
      });
      return sendSuccess(res, { requestId: relationship._id.toString() }, 201);
    } catch (error) {
      if (error.code === 11000) {
        throw new AppError(
          'A friend request already exists',
          409,
          'REQUEST_ALREADY_EXISTS',
        );
      }
      throw error;
    }
  }),
);

router.post(
  '/requests/:requestId/accept',
  wrapAsync(async (req, res) => {
    const requestId = parseUserId(req.params.requestId);
    const relationship = await Friendship.findOne({
      _id: requestId,
      status: 'pending',
      requestedBy: { $ne: req.user.id },
      $or: [{ userA: req.user.id }, { userB: req.user.id }],
    });
    if (!relationship) {
      throw new AppError(
        'Incoming friend request not found',
        404,
        'REQUEST_NOT_FOUND',
      );
    }

    relationship.status = 'accepted';
    await relationship.save();
    return sendSuccess(res, { accepted: true });
  }),
);

router.delete(
  '/requests/:requestId',
  wrapAsync(async (req, res) => {
    const requestId = parseUserId(req.params.requestId);
    const result = await Friendship.deleteOne({
      _id: requestId,
      status: 'pending',
      $or: [{ userA: req.user.id }, { userB: req.user.id }],
    });
    if (result.deletedCount === 0) {
      throw new AppError(
        'Pending friend request not found',
        404,
        'REQUEST_NOT_FOUND',
      );
    }
    return sendSuccess(res, { removed: true });
  }),
);

router.delete(
  '/:friendId',
  wrapAsync(async (req, res) => {
    const friendId = parseUserId(req.params.friendId);
    if (friendId === req.user.id) {
      throw new AppError('Invalid friend ID', 400, 'VALIDATION_ERROR');
    }

    const result = await Friendship.deleteOne({
      ...getPair(req.user.id, friendId),
      status: 'accepted',
    });
    if (result.deletedCount === 0) {
      throw new AppError('Friend not found', 404, 'FRIEND_NOT_FOUND');
    }
    return sendSuccess(res, { removed: true });
  }),
);

export default router;
