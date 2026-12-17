import { create } from 'zustand';
import { audioManager } from '../lib/audioManager';

let nextId = 1;

export const useToastStore = create((set) => ({
  toasts: [],
  notifications: [],

  push({ title, message, variant = 'info', durationMs = 4000, silent = false, record = true }) {
    const id = nextId++;
    const item = {
      id,
      title,
      message,
      variant, // 'info' | 'success' | 'warning' | 'error' | 'achievement'
      createdAt: new Date().toISOString(),
      read: false,
    };

    if (!silent) {
      if (variant === 'achievement') audioManager.play('achievement');
      else if (variant === 'error') audioManager.play('submitFail');
      else audioManager.play('notification');
    }

    set((state) => ({
      toasts: [...state.toasts.slice(-3), item],
      notifications: record ? [item, ...state.notifications].slice(0, 20) : state.notifications,
    }));

    if (durationMs > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, durationMs);
    }

    return id;
  },

  dismiss(id) {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  markAllRead() {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  clearNotifications() {
    set({ notifications: [] });
  },
}));
