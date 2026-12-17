/**
 * CodeClash AudioManager — Original Web Audio API Synthwave Soundtrack & Tactical SFX.
 *
 * Design rules:
 * - Zero copyrighted assets; 100% original synthesized soundscapes.
 * - Strict autoplay compliance: AudioContext created/resumed only after user gesture.
 * - Single-instance loop management to avoid duplicate playback or memory leaks.
 */

const STORAGE_KEY = 'codeclash-audio-prefs';

const DEFAULT_PREFS = {
  muted: false,
  musicEnabled: false,
  sfxEnabled: true,
  masterVolume: 0.7,
  musicVolume: 0.35,
  sfxVolume: 0.65,
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.compressor = null;

    this.prefs = loadPrefs();
    this.unlocked = false;
    this.musicMode = 'lobby'; // 'lobby' | 'arena'
    this.isMusicPlaying = false;
    this._schedulerTimer = null;
    this._stepIndex = 0;
    this._padTimer = null;
    this._activeNodes = new Set();
    this._lastHoverAt = 0;
    this._listeners = new Set();
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify() {
    const snapshot = this.getState();
    this._listeners.forEach((fn) => fn(snapshot));
  }

  getState() {
    return {
      ...this.prefs,
      unlocked: this.unlocked,
      isMusicPlaying: this.isMusicPlaying,
      musicMode: this.musicMode,
    };
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._applyGains();
    }

    return this.ctx;
  }

  _applyGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const master = this.prefs.muted ? 0 : this.prefs.masterVolume;
    const music = this.prefs.musicEnabled && !this.prefs.muted ? this.prefs.musicVolume : 0;
    const sfx = this.prefs.sfxEnabled && !this.prefs.muted ? this.prefs.sfxVolume : 0;

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(music, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);
  }

  /**
   * Must be called inside a user gesture handler (click/keydown) to unlock Web Audio.
   */
  async unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    this.unlocked = ctx.state === 'running';
    if (this.unlocked && this.prefs.musicEnabled && !this.isMusicPlaying) {
      this.startMusic(this.musicMode);
    }
    this._notify();
    return this.unlocked;
  }

  updatePrefs(partial) {
    this.prefs = { ...this.prefs, ...partial };
    savePrefs(this.prefs);
    this._applyGains();

    if (partial.musicEnabled === false || partial.muted === true) {
      if (partial.musicEnabled === false) {
        this.stopMusic();
      }
    } else if (partial.musicEnabled === true && !this.prefs.muted) {
      this.unlock().then((ok) => {
        if (ok) this.startMusic(this.musicMode);
      });
    }

    this._notify();
  }

  setMusicMode(mode) {
    const next = mode === 'arena' ? 'arena' : 'lobby';
    if (this.musicMode === next) return;
    this.musicMode = next;
    if (this.isMusicPlaying) {
      this.stopMusic();
      this.startMusic(next);
    } else {
      this._notify();
    }
  }

  startMusic(mode = this.musicMode) {
    this.musicMode = mode === 'arena' ? 'arena' : 'lobby';
    if (!this.prefs.musicEnabled || this.prefs.muted) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    // Prevent duplicate loops
    this.stopMusic(false);
    this.isMusicPlaying = true;
    this._stepIndex = 0;

    const isArena = this.musicMode === 'arena';
    const stepMs = isArena ? 240 : 380; // ~125 BPM 8th feel in arena, calm in lobby

    // D minor / Dorian cybernetic progressions (Hz)
    const bassRoots = isArena
      ? [73.42, 73.42, 87.31, 65.41, 73.42, 73.42, 98.0, 82.41] // D2, F2, C2, G2, E2
      : [73.42, 65.41, 58.27, 65.41]; // D2, C2, Bb1, C2

    const arpScale = isArena
      ? [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 349.23, 392.0]
      : [293.66, 349.23, 440.0, 523.25];

    const playStep = () => {
      if (!this.isMusicPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this._stepIndex;
      this._stepIndex += 1;

      // Sub bass pulse
      const rootIdx = Math.floor(step / (isArena ? 2 : 4)) % bassRoots.length;
      const bassFreq = bassRoots[rootIdx];
      this._playSynthNote({
        freq: bassFreq,
        type: isArena ? 'sawtooth' : 'triangle',
        duration: isArena ? 0.2 : 0.34,
        gain: isArena ? 0.14 : 0.11,
        filterFreq: isArena ? 320 : 210,
        target: this.musicGain,
        when: now,
      });

      // Soft cybernetic arp every 2nd step (or every step in arena)
      if (isArena || step % 2 === 0) {
        const arpFreq = arpScale[step % arpScale.length];
        this._playSynthNote({
          freq: arpFreq,
          type: 'sine',
          duration: isArena ? 0.18 : 0.42,
          gain: isArena ? 0.055 : 0.038,
          filterFreq: 1400,
          target: this.musicGain,
          when: now,
        });
      }

      // Ambient pad chord every 8 steps
      if (step % 8 === 0) {
        const chord = isArena ? [146.83, 220.0, 261.63] : [146.83, 220.0, 349.23];
        chord.forEach((f) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: isArena ? 1.8 : 2.8,
            gain: 0.032,
            filterFreq: 650,
            attack: 0.35,
            target: this.musicGain,
            when: now,
          });
        });
      }
    };

    playStep();
    this._schedulerTimer = window.setInterval(playStep, stepMs);
    this._notify();
  }

  stopMusic(notify = true) {
    if (this._schedulerTimer) {
      clearInterval(this._schedulerTimer);
      this._schedulerTimer = null;
    }
    if (this._padTimer) {
      clearInterval(this._padTimer);
      this._padTimer = null;
    }
    this.isMusicPlaying = false;
    this._activeNodes.forEach((node) => {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {
        // already stopped
      }
    });
    this._activeNodes.clear();
    if (notify) this._notify();
  }

  _playSynthNote({
    freq,
    type = 'sine',
    duration = 0.2,
    gain = 0.1,
    filterFreq = 1800,
    attack = 0.012,
    target,
    when,
    freqEnd = null,
  }) {
    if (!this.ctx || !target) return;
    const now = when ?? this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(target);

    this._activeNodes.add(osc);
    osc.onended = () => {
      this._activeNodes.delete(osc);
      try {
        osc.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // ignore
      }
    };

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Play a named sound effect. Safe if audio is muted/locked.
   */
  play(name) {
    if (this.prefs.muted || !this.prefs.sfxEnabled) return;

    // Hover is non-gesture; only play if already unlocked
    if (name === 'hover') {
      const nowMs = performance.now();
      if (!this.unlocked || nowMs - this._lastHoverAt < 60) return;
      this._lastHoverAt = nowMs;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      if (name === 'hover') return;
      ctx.resume().then(() => {
        this.unlocked = ctx.state === 'running';
        this._triggerSfx(name);
      }).catch(() => {});
      return;
    }

    this.unlocked = true;
    this._triggerSfx(name);
  }

  _triggerSfx(name) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    switch (name) {
      case 'hover':
        this._playSynthNote({
          freq: 780,
          type: 'sine',
          duration: 0.035,
          gain: 0.04,
          attack: 0.004,
          target: this.sfxGain,
          when: now,
        });
        break;

      case 'click':
        this._playSynthNote({
          freq: 520,
          freqEnd: 260,
          type: 'triangle',
          duration: 0.055,
          gain: 0.14,
          attack: 0.003,
          target: this.sfxGain,
          when: now,
        });
        break;

      case 'ready':
        [523.25, 783.99].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: 0.14,
            gain: 0.16,
            target: this.sfxGain,
            when: now + i * 0.07,
          });
        });
        break;

      case 'matchFound':
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: 0.22,
            gain: 0.16,
            target: this.sfxGain,
            when: now + i * 0.07,
          });
        });
        break;

      case 'tick':
        this._playSynthNote({
          freq: 880,
          freqEnd: 660,
          type: 'sine',
          duration: 0.09,
          gain: 0.18,
          attack: 0.005,
          target: this.sfxGain,
          when: now,
        });
        break;

      case 'matchStart':
        this._playSynthNote({
          freq: 110,
          freqEnd: 55,
          type: 'sawtooth',
          duration: 0.55,
          gain: 0.22,
          filterFreq: 500,
          target: this.sfxGain,
          when: now,
        });
        [440, 659.25, 880, 1174.66].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: 0.35,
            gain: 0.15,
            target: this.sfxGain,
            when: now + i * 0.05,
          });
        });
        break;

      case 'submitSuccess':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'sine',
            duration: 0.2,
            gain: 0.18,
            target: this.sfxGain,
            when: now + i * 0.065,
          });
        });
        break;

      case 'submitFail':
        [220, 165].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'sawtooth',
            duration: 0.18,
            gain: 0.15,
            filterFreq: 650,
            target: this.sfxGain,
            when: now + i * 0.12,
          });
        });
        break;

      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: i === 4 ? 0.55 : 0.22,
            gain: 0.18,
            target: this.sfxGain,
            when: now + i * 0.09,
          });
        });
        break;

      case 'defeat':
        [392.0, 349.23, 293.66, 220.0].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'triangle',
            duration: 0.3,
            gain: 0.15,
            filterFreq: 800,
            target: this.sfxGain,
            when: now + i * 0.13,
          });
        });
        break;

      case 'achievement':
        [659.25, 880, 1174.66, 1567.98].forEach((f, i) => {
          this._playSynthNote({
            freq: f,
            type: 'sine',
            duration: 0.28,
            gain: 0.16,
            target: this.sfxGain,
            when: now + i * 0.075,
          });
        });
        break;

      case 'notification':
        this._playSynthNote({
          freq: 740,
          type: 'sine',
          duration: 0.14,
          gain: 0.12,
          target: this.sfxGain,
          when: now,
        });
        this._playSynthNote({
          freq: 987.77,
          type: 'sine',
          duration: 0.18,
          gain: 0.12,
          target: this.sfxGain,
          when: now + 0.07,
        });
        break;

      default:
        break;
    }
  }

  destroy() {
    this.stopMusic(false);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioManager = new AudioManager();
export default audioManager;
