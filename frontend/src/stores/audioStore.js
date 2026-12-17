import { create } from 'zustand';
import { audioManager } from '../lib/audioManager';

export const useAudioStore = create((set) => {
  const initial = audioManager.getState();

  // Keep store synced with AudioManager state changes
  audioManager.subscribe((snapshot) => {
    set(snapshot);
  });

  return {
    ...initial,

    unlock: () => audioManager.unlock(),
    play: (sfx) => audioManager.play(sfx),
    setMusicMode: (mode) => audioManager.setMusicMode(mode),
    toggleMute: () => {
      const cur = audioManager.getState();
      audioManager.unlock();
      audioManager.updatePrefs({ muted: !cur.muted });
    },
    toggleMusic: () => {
      const cur = audioManager.getState();
      audioManager.unlock();
      audioManager.updatePrefs({ musicEnabled: !cur.musicEnabled, muted: false });
    },
    toggleSfx: () => {
      const cur = audioManager.getState();
      audioManager.unlock();
      audioManager.updatePrefs({ sfxEnabled: !cur.sfxEnabled });
    },
    setMasterVolume: (masterVolume) => audioManager.updatePrefs({ masterVolume }),
    setMusicVolume: (musicVolume) => audioManager.updatePrefs({ musicVolume }),
    setSfxVolume: (sfxVolume) => audioManager.updatePrefs({ sfxVolume }),
  };
});
