import { create } from 'zustand';
import api from '../lib/api';
import { connectSocket, getSocket } from '../lib/socket';
import { useToastStore } from './toastStore';
import { useAuthStore } from './authStore';
import { audioManager } from '../lib/audioManager';

export const useRoomStore = create((set, get) => ({
  room: null,
  contestStatus: null,
  lobbyFeed: [],
  loading: false,
  error: null,

  setRoom(room) {
    set({ room, error: null });
  },

  addFeedItem(text, tone = 'info') {
    set((state) => ({
      lobbyFeed: [
        { id: `${Date.now()}-${Math.random()}`, text, tone, at: new Date().toISOString() },
        ...state.lobbyFeed,
      ].slice(0, 15),
    }));
  },

  async createRoom(options = {}) {
    set({ loading: true, error: null, contestStatus: null, lobbyFeed: [] });
    try {
      const { data } = await api.post('/rooms', options);
      set({ room: data.data.room, loading: false });
      get().addFeedItem(`Room ${data.data.room.code} initialized.`, 'cyan');
      get().bindSocket(data.data.room.id);
      return data.data.room;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  async joinRoom(code) {
    set({ loading: true, error: null, contestStatus: null, lobbyFeed: [] });
    try {
      const { data } = await api.post('/rooms/join', { code });
      set({ room: data.data.room, loading: false });
      audioManager.play('matchFound');
      get().addFeedItem(`Joined room ${data.data.room.code}.`, 'cyan');
      get().bindSocket(data.data.room.id);
      return data.data.room;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  async fetchRoom(roomId) {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/rooms/${roomId}`);
      set({ room: data.data.room, loading: false });
      get().bindSocket(roomId);
      return data.data.room;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  async setReady(ready) {
    const prevRoom = get().room;
    if (!prevRoom) return;
    const currentUserId = useAuthStore.getState().user?.id;

    // Optimistic update so Lock In feels instantaneous
    if (currentUserId && Array.isArray(prevRoom.participants)) {
      set({
        room: {
          ...prevRoom,
          participants: prevRoom.participants.map((p) =>
            p.userId === currentUserId ? { ...p, ready } : p
          ),
        },
      });
    }
    audioManager.play('ready');

    try {
      const { data } = await api.post(`/rooms/${prevRoom.id}/ready`, { ready });
      set({ room: data.data.room });
      const s = getSocket();
      if (s.connected) {
        s.emit('lobby:ready', { roomId: prevRoom.id, ready });
      }
    } catch (err) {
      set({ room: prevRoom });
      useToastStore.getState().push({
        title: 'Ready State Failed',
        message: err.message || 'Could not update ready state.',
        variant: 'error',
      });
      throw err;
    }
  },

  async updateConfig(config) {
    const { room } = get();
    if (!room) return;
    const { data } = await api.patch(`/rooms/${room.id}/config`, config);
    set({ room: data.data.room });
    get().addFeedItem('Host updated match parameters.', 'amber');
  },

  async leaveRoom() {
    const { room } = get();
    if (!room) return;
    try {
      await api.post(`/rooms/${room.id}/leave`);
      const s = getSocket();
      if (s.connected) {
        s.emit('room:leave', { roomId: room.id });
      }
    } finally {
      set({ room: null, contestStatus: null, lobbyFeed: [] });
    }
  },

  bindSocket(roomId) {
    const s = connectSocket();
    s.off('lobby:update');
    s.off('lobby:closed');
    s.off('contest:status');
    s.off('connect');

    const joinRoomChannel = () => {
      s.emit('room:join', { roomId }, (ack) => {
        if (ack?.ok && ack.room) set({ room: ack.room });
      });
    };

    s.on('connect', joinRoomChannel);
    if (s.connected) {
      joinRoomChannel();
    }

    s.on('lobby:update', (lobby) => {
      const prev = get().room;
      if (prev && lobby.participants.length > prev.participants.length) {
        const joined = lobby.participants.find(
          (p) => !prev.participants.some((old) => old.userId === p.userId)
        );
        if (joined) {
          audioManager.play('matchFound');
          get().addFeedItem(`${joined.displayName} entered the lobby.`, 'emerald');
        }
      } else if (prev && lobby.participants.length < prev.participants.length) {
        const left = prev.participants.find(
          (old) => !lobby.participants.some((p) => p.userId === old.userId)
        );
        if (left) {
          get().addFeedItem(`${left.displayName} left the lobby.`, 'amber');
        }
      }
      set({ room: lobby });
    });

    s.on('contest:status', (status) => {
      set({ contestStatus: status });
      get().addFeedItem(
        status.hostApproved
          ? 'Contest locked and approved by host!'
          : `Contest drafted (${status.problemCount} problem${status.problemCount > 1 ? 's' : ''}).`,
        status.hostApproved ? 'emerald' : 'cyan'
      );
    });

    s.on('lobby:closed', () => {
      set({ room: null, contestStatus: null, error: 'Room closed by host' });
      useToastStore.getState().push({
        title: 'Room Closed',
        message: 'The lobby was closed because all players left.',
        variant: 'warning',
      });
    });
  },

  clear() {
    set({ room: null, contestStatus: null, lobbyFeed: [], error: null, loading: false });
  },
}));
