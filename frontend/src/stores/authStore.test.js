import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
  setAccessToken: vi.fn(),
  registerRefreshHandler: vi.fn(),
  disconnectSocket: vi.fn(),
}));

vi.mock('../lib/api', () => ({
  default: { post: mocks.post, get: mocks.get },
  setAccessToken: mocks.setAccessToken,
  registerRefreshHandler: mocks.registerRefreshHandler,
}));

vi.mock('../lib/socket', () => ({
  disconnectSocket: mocks.disconnectSocket,
}));

let useAuthStore;

beforeAll(async () => {
  const entries = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => entries.get(key) || null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  });
  ({ useAuthStore } = await import('./authStore.js'));
});

beforeEach(() => {
  mocks.post.mockReset();
  mocks.get.mockReset();
  mocks.setAccessToken.mockReset();
  mocks.disconnectSocket.mockReset();
  useAuthStore.getState().clearSession();
});

describe('auth session refresh', () => {
  it('shares one refresh request between concurrent callers', async () => {
    const user = { id: 'user-id' };
    let resolveRefresh;
    mocks.post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        })
    );

    const first = useAuthStore.getState().refresh();
    const second = useAuthStore.getState().refresh();

    expect(mocks.post).toHaveBeenCalledTimes(1);

    resolveRefresh({ data: { data: { user, accessToken: 'access-token' } } });
    await expect(Promise.all([first, second])).resolves.toEqual([user, user]);
    expect(useAuthStore.getState().user).toEqual(user);
  });

  it('does not authenticate until email verification succeeds', async () => {
    const registration = { verificationRequired: true, email: 'player@example.com' };
    mocks.post.mockResolvedValueOnce({ data: { data: registration } });

    await expect(
      useAuthStore.getState().register({
        username: 'player',
        email: 'player@example.com',
        password: 'password123',
      })
    ).resolves.toEqual(registration);
    expect(useAuthStore.getState().accessToken).toBeNull();

    const user = { id: 'verified-user' };
    mocks.post.mockResolvedValueOnce({
      data: { data: { user, accessToken: 'verified-access-token' } },
    });
    await expect(
      useAuthStore.getState().verifyEmail({ email: registration.email, code: '123456' })
    ).resolves.toEqual(user);
    expect(useAuthStore.getState().accessToken).toBe('verified-access-token');
  });

  it('authenticates immediately on register when verification is not required', async () => {
    const user = { id: 'instant-user', username: 'rookie' };
    const registration = {
      verificationRequired: false,
      user,
      accessToken: 'instant-access-token',
    };
    mocks.post.mockResolvedValueOnce({ data: { data: registration } });

    await expect(
      useAuthStore.getState().register({
        username: 'rookie',
        email: 'rookie@example.com',
        password: 'password123',
      })
    ).resolves.toEqual(registration);
    expect(useAuthStore.getState().user).toEqual(user);
    expect(useAuthStore.getState().accessToken).toBe('instant-access-token');
  });
});
