import { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, Music, Sliders, Radio } from 'lucide-react';
import { useAudioStore } from '../stores/audioStore';

export default function AudioControls({ compact = false }) {
  const {
    muted,
    musicEnabled,
    sfxEnabled,
    masterVolume,
    musicVolume,
    sfxVolume,
    isMusicPlaying,
    musicMode,
    toggleMute,
    toggleMusic,
    toggleSfx,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    play,
  } = useAudioStore();

  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          toggleMusic();
          play('click');
        }}
        title={musicEnabled ? 'Pause Synthwave Soundtrack' : 'Play Synthwave Soundtrack'}
        aria-label={musicEnabled ? 'Pause soundtrack' : 'Play soundtrack'}
        className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
          musicEnabled && !muted
            ? 'border-cyan/50 bg-cyan/15 text-cyan shadow-cyan-glow'
            : 'border-surface-300 bg-surface-100/80 text-ink-muted hover:border-cyan/40 hover:text-ink'
        }`}
      >
        {isMusicPlaying && !muted ? (
          <Radio className="h-3.5 w-3.5 animate-pulse" />
        ) : (
          <Music className="h-3.5 w-3.5" />
        )}
        {!compact && (
          <span className="hidden md:inline font-hud uppercase tracking-wider">
            {musicEnabled && !muted ? (musicMode === 'arena' ? 'Arena OST' : 'Synth OST') : 'OST Off'}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          toggleMute();
        }}
        title={muted ? 'Unmute all audio' : 'Mute all audio'}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
          muted
            ? 'border-danger/40 bg-danger/10 text-danger-soft'
            : 'border-surface-300 bg-surface-100/80 text-ink-muted hover:border-cyan/40 hover:text-ink'
        }`}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      <button
        type="button"
        onClick={() => {
          play('click');
          setOpen((v) => !v);
        }}
        title="Audio Mixer Settings"
        aria-label="Audio settings"
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
          open
            ? 'border-cyan bg-cyan/15 text-cyan'
            : 'border-surface-300 bg-surface-100/80 text-ink-muted hover:border-cyan/40 hover:text-ink'
        }`}
      >
        <Sliders className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div className="hud-panel-cyan absolute right-0 top-10 z-50 w-72 p-4 animate-slide-up">
          <div className="flex items-center justify-between border-b border-surface-300/70 pb-2.5">
            <div>
              <p className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                Audio Telemetry
              </p>
              <p className="text-[11px] text-ink-dim">
                Web Audio Synth · {musicMode === 'arena' ? 'Arena Mode' : 'Lobby Mode'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              className={`rounded px-2 py-1 text-[11px] font-semibold uppercase ${
                muted ? 'bg-danger/20 text-danger-soft' : 'bg-emerald/15 text-emerald-soft'
              }`}
            >
              {muted ? 'Muted' : 'Active'}
            </button>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-ink-muted">
                <span>Master Output</span>
                <span className="font-mono text-ink">{Math.round(masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={masterVolume}
                onChange={(e) => setMasterVolume(Number(e.target.value))}
                className="w-full accent-cyan cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-ink-muted">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={musicEnabled}
                    onChange={toggleMusic}
                    className="accent-cyan rounded"
                  />
                  <span>Synthwave Music</span>
                </label>
                <span className="font-mono text-ink">{Math.round(musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                className="w-full accent-cyan cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-ink-muted">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sfxEnabled}
                    onChange={toggleSfx}
                    className="accent-cyan rounded"
                  />
                  <span>Tactical SFX</span>
                </label>
                <span className="font-mono text-ink">{Math.round(sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={sfxVolume}
                onChange={(e) => setSfxVolume(Number(e.target.value))}
                className="w-full accent-cyan cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
