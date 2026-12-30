import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  userFindById: vi.fn(),
  roomFindOne: vi.fn(),
  roomExists: vi.fn(),
  roomCreate: vi.fn(),
  roomFindById: vi.fn(),
  generateCode: vi.fn(),
}));

vi.mock('../models/User.js', () => ({
  default: { findById: mocks.userFindById },
}));

vi.mock('../models/Room.js', () => ({
  default: {
    findOne: mocks.roomFindOne,
    exists: mocks.roomExists,
    create: mocks.roomCreate,
    findById: mocks.roomFindById,
    generateCode: mocks.generateCode,
  },
}));

import { createRoom, leaveRoom } from './room.service.js';

const user = {
  _id: 'user-id',
  username: 'room_host',
  displayName: 'Room Host',
};

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.userFindById.mockResolvedValue(user);
  mocks.roomFindOne.mockReturnValue({
    select: vi.fn().mockResolvedValue(null),
  });
  mocks.roomExists.mockResolvedValue(false);
  mocks.generateCode.mockReturnValue('ABC123');
  mocks.roomCreate.mockResolvedValue({ toLobbyState: () => ({ id: 'room-id' }) });
});

describe('room lifecycle service', () => {
  it('prevents a host from creating a second active room', async () => {
    mocks.roomFindOne.mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: 'active-room-id' }),
    });

    await expect(createRoom(user._id)).rejects.toMatchObject({
      statusCode: 409,
      code: 'ROOM_ALREADY_ACTIVE',
    });
    expect(mocks.roomCreate).not.toHaveBeenCalled();
  });

  it('maps concurrent active-room creation conflicts to a client error', async () => {
    mocks.roomCreate.mockRejectedValueOnce(
      Object.assign(new Error('Duplicate active host'), {
        code: 11000,
        keyPattern: { activeHost: 1 },
      })
    );

    await expect(createRoom(user._id)).rejects.toMatchObject({
      statusCode: 409,
      code: 'ROOM_ALREADY_ACTIVE',
    });
  });

  it('closes the whole lobby when its host leaves', async () => {
    const room = {
      status: 'lobby',
      activeHost: user._id,
      participants: [
        { user: { equals: (id) => id === user._id }, role: 'host' },
        { user: { equals: (id) => id === 'guest-id' }, role: 'player' },
      ],
      save: vi.fn().mockResolvedValue(undefined),
    };
    mocks.roomFindById.mockResolvedValue(room);

    const result = await leaveRoom(user._id, 'room-id');

    expect(result).toBeNull();
    expect(room.status).toBe('expired');
    expect(room.activeHost).toBeUndefined();
    expect(room.participants).toEqual([]);
    expect(room.save).toHaveBeenCalledOnce();
  });
});
