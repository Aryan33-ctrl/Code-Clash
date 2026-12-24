import { create } from 'zustand';
import api from '../lib/api';
import { connectSocket } from '../lib/socket';
import { audioManager } from '../lib/audioManager';
import { useToastStore } from './toastStore';

export const useMatchStore = create((set, get) => ({
  match: null,
  contest: null,
  submissions: [],
  lastSubmission: null,
  sampleRunResult: null,
  matchEvents: [],
  submissionsError: null,
  loading: false,
  runningSample: false,
  submitting: false,
  error: null,

  setMatch(match) {
    set({ match });
  },

  addEvent(text, tone = 'info') {
    set((state) => ({
      matchEvents: [
        { id: `${Date.now()}-${Math.random()}`, text, tone, at: new Date().toISOString() },
        ...state.matchEvents,
      ].slice(0, 30),
    }));
  },

  async fetchMatch(matchId) {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/matches/${matchId}`);
      const m = data.data.match;
      set({ match: m, loading: false });
      get().bindMatchSocket(matchId, m.roomId);
      return m;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  async fetchProblems(matchId) {
    set({ contest: null });
    const { data } = await api.get(`/matches/${matchId}/problems`);
    set({ contest: data.data.contest });
    return data.data.contest;
  },

  async fetchSubmissions(matchId) {
    set({ submissions: [], lastSubmission: null, submissionsError: null });
    try {
      const { data } = await api.get(`/matches/${matchId}/submissions`);
      const list = data.data.submissions || [];
      set({
        submissions: list,
        lastSubmission: list[0] || get().lastSubmission,
        submissionsError: null,
      });
      return list;
    } catch (err) {
      set({ submissionsError: err.message || 'Could not load submission history.' });
      return [];
    }
  },

  async fetchContestForHost(contestId) {
    try {
      const { data } = await api.get(`/contests/${contestId}`);
      set({ contest: data.data.contest });
      return data.data.contest;
    } catch {
      return null;
    }
  },

  async runSample({ matchId, problemId, language, sourceCode, customInput = null }) {
    set({ runningSample: true, error: null, sampleRunResult: null });
    try {
      const { data } = await api.post(`/matches/${matchId}/run`, {
        problemId,
        language,
        sourceCode,
        ...(customInput !== null && customInput !== undefined ? { customInput } : {}),
      });
      const result = data.data.result;
      set({ sampleRunResult: result, runningSample: false });
      if (result.status === 'accepted' || result.status === 'ran') {
        audioManager.play('ready');
      } else {
        audioManager.play('submitFail');
      }
      return result;
    } catch (err) {
      set({ error: err.message, runningSample: false });
      audioManager.play('submitFail');
      throw err;
    }
  },

  async submit({ matchId, problemId, language, sourceCode }) {
    set({ submitting: true, error: null });
    try {
      const { data } = await api.post(`/matches/${matchId}/submit`, {
        problemId,
        language,
        sourceCode,
      });
      const sub = data.data.submission;
      set((state) => ({
        lastSubmission: sub,
        submissions: [sub, ...state.submissions.filter((s) => s.id !== sub.id)],
        submissionsError: null,
        submitting: false,
      }));
      if (sub.status === 'accepted') {
        audioManager.play('submitSuccess');
        useToastStore.getState().push({
          title: 'Solution Accepted!',
          message: `${sub.passedCount}/${sub.totalCount} tests passed${sub.pointsAwarded ? ` · +${sub.pointsAwarded} pts` : ''}`,
          variant: 'success',
        });
      } else {
        audioManager.play('submitFail');
      }
      await get().fetchMatch(matchId);
      return sub;
    } catch (err) {
      set({ error: err.message, submitting: false });
      audioManager.play('submitFail');
      throw err;
    }
  },

  async completeMatch(matchId) {
    try {
      const { data } = await api.post(`/matches/${matchId}/complete`);
      const completedMatch = data.data.match;
      set({ match: completedMatch });
      return completedMatch;
    } catch (err) {
      set({ error: err.message });
      throw err;
    }
  },

  async generateContest(roomId, useAi = true) {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post(`/contests/room/${roomId}/generate`, { useAi });
      set({ contest: data.data.contest, loading: false });
      return data.data.contest;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  async approveContest(contestId) {
    const { data } = await api.post(`/contests/${contestId}/approve`);
    set({ contest: data.data.contest });
    return data.data.contest;
  },

  async startMatch(roomId) {
    set({ loading: true, error: null, matchEvents: [] });
    try {
      const { data } = await api.post(`/contests/room/${roomId}/start`);
      const m = data.data.match;
      set({ match: m, loading: false });
      get().bindMatchSocket(m.id, m.roomId || roomId);
      return m;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  bindMatchSocket(matchId, roomId) {
    const s = connectSocket();
    s.off('match:state');
    s.off('match:finished');
    s.off('submission:result');
    s.off('connect');

    const syncAndJoin = () => {
      if (roomId) {
        s.emit('room:join', { roomId });
      }
      s.emit('match:sync', { matchId }, (ack) => {
        if (ack?.ok) set({ match: ack.match });
      });
    };

    s.on('connect', syncAndJoin);
    if (s.connected) {
      syncAndJoin();
    }

    s.on('match:state', (match) => {
      const prev = get().match;
      if (prev?.status === 'countdown' && match.status === 'running') {
        audioManager.play('matchStart');
        get().addEvent('Match LIVE — Engage!', 'cyan');
      }
      set({ match });
    });

    s.on('match:finished', (match) => {
      get().addEvent('Match completed — Finalizing standings.', 'amber');
      set({ match });
    });

    s.on('submission:result', ({ userId, submission }) => {
      const curMatch = get().match;
      const player = curMatch?.participants?.find((p) => p.userId === userId);
      const name = player?.displayName || 'Player';
      const accepted = submission?.status === 'accepted';
      get().addEvent(
        `${name} → ${submission?.status?.replace(/_/g, ' ')} (${submission?.passedCount ?? 0}/${submission?.totalCount ?? 0})`,
        accepted ? 'emerald' : 'danger'
      );
    });
  },

  clear() {
    set({
      match: null,
      contest: null,
      submissions: [],
      lastSubmission: null,
      sampleRunResult: null,
      matchEvents: [],
      submissionsError: null,
      error: null,
    });
  },
}));
