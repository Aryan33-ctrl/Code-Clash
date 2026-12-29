import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { setAccessToken, registerRefreshHandler } from '../lib/api';
import { disconnectSocket } from '../lib/socket';

let sessionRefreshPromise = null;

/**
 * Auth store — keeps access tokens in memory and relies on HTTP-only cookies for refresh.
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isLoading: false,
      bootstrapping: true,
      error: null,

      setSession({ user, accessToken }) {
        setAccessToken(accessToken);
        set({
          user,
          accessToken: accessToken || null,
          error: null,
        });
      },

      loginWithTestProfile() {
        const user = {
          id: '000000000000000000000001',
          username: 'test-player',
          email: 'test-player@codeclash.local',
          displayName: 'Test Player',
          role: 'student',
          level: 3,
          xp: 240,
          rating: 1120,
          currentStreak: 2,
          bestStreak: 4,
          createdAt: '2025-01-01T00:00:00.000Z',
          isTestProfile: true,
        };
        setAccessToken(null);
        set({
          user,
          accessToken: null,
          bootstrapping: false,
          error: null,
        });
        return user;
      },

      clearSession() {
        setAccessToken(null);
        disconnectSocket();
        set({
          user: null,
          accessToken: null,
          error: null,
        });
      },

      async register({ username, email, password, displayName }) {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post('/auth/register', {
            username,
            email,
            password,
            displayName,
          });
          if (data.data?.accessToken && data.data?.user) {
            get().setSession(data.data);
          }
          return data.data;
        } catch (err) {
          set({ error: err.message || 'Registration failed' });
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      async login({ identifier, password }) {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post('/auth/login', { identifier, password });
          get().setSession(data.data);
          return data.data.user;
        } catch (err) {
          set({ error: err.message || 'Login failed' });
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      async verifyEmail({ email, code }) {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post('/auth/verify-email', { email, code });
          get().setSession(data.data);
          return data.data.user;
        } catch (err) {
          set({ error: err.message || 'Email verification failed' });
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      async resendVerification(email) {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post('/auth/resend-verification', { email });
          return data.data;
        } catch (err) {
          set({ error: err.message || 'Could not request a verification email' });
          throw err;
        } finally {
          set({ isLoading: false });
        }
      },

      async logout() {
        const { user } = get();
        if (!user?.isTestProfile) {
          try {
            await api.post('/auth/logout');
          } catch {
            // Ignore network errors on logout
          }
        }
        get().clearSession();
      },

      async refresh() {
        if (!sessionRefreshPromise) {
          sessionRefreshPromise = api
            .post('/auth/refresh')
            .then(({ data }) => {
              get().setSession(data.data);
              return data.data.user;
            })
            .catch(() => {
              get().clearSession();
              return null;
            })
            .finally(() => {
              sessionRefreshPromise = null;
            });
        }
        return sessionRefreshPromise;
      },

      async fetchMe() {
        const { user, accessToken } = get();
        if (user?.isTestProfile && !accessToken) return user;
        try {
          const { data } = await api.get('/auth/me');
          set({ user: data.data.user });
          return data.data.user;
        } catch {
          get().clearSession();
          return null;
        }
      },

      async updateAvatar(avatarUrl) {
        const { user, accessToken } = get();
        if (!user) return null;
        if (user.isTestProfile && !accessToken) {
          const updated = { ...user, avatarUrl: avatarUrl ?? null };
          set({ user: updated });
          return updated;
        }
        const { data } = await api.patch('/auth/me', { avatarUrl: avatarUrl ?? null });
        set({ user: data.data.user });
        return data.data.user;
      },

      /**
       * Bootstrap session on app load: restore token header, then validate / refresh.
       */
      async bootstrap() {
        set({ bootstrapping: true });
        try {
          const { accessToken, user } = get();
          if (user?.isTestProfile && !accessToken) {
            return user;
          }
          if (!user && !accessToken) {
            return null;
          }
          if (accessToken) {
            setAccessToken(accessToken);
            const me = await get().fetchMe();
            if (me) return me;
          }
          return await get().refresh();
        } finally {
          set({ bootstrapping: false });
        }
      },
    }),
    {
      name: 'codeclash-auth',
      version: 1,
      partialize: (state) => ({
        user: state.user,
      }),
      migrate: (state) => ({ user: state?.user || null }),
      onRehydrateStorage: () => (state) => {
        if (state) setAccessToken(null);
      },
    }
  )
);

registerRefreshHandler(() => useAuthStore.getState().refresh());
