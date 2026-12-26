import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function PlayerAvatar({
  name = 'Player',
  avatarUrl = null,
  size = 'md',
  connected,
  highlight = false,
  enlargeable = false,
}) {
  const [imgError, setImgError] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-xl',
    xl: 'h-20 w-20 text-3xl',
  };

  const showImage = Boolean(avatarUrl) && !imgError;

  const avatarFrameClass = `flex items-center justify-center overflow-hidden rounded-xl border font-display font-bold transition ${
    sizes[size] || sizes.md
  } ${
    highlight
      ? 'border-cyan/70 bg-gradient-to-br from-cyan/25 to-surface-100 text-cyan shadow-cyan-glow'
      : 'border-surface-300 bg-gradient-to-br from-surface-200 to-surface-100 text-ink'
  }`;

  const avatarContent = showImage ? (
    <img
      src={avatarUrl}
      alt={`${name} avatar`}
      className="h-full w-full object-cover"
      onError={() => setImgError(true)}
    />
  ) : (
    initial
  );

  return (
    <div className="relative inline-flex shrink-0">
      {enlargeable ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={`View ${name} profile picture`}
          aria-label={`View ${name} profile picture`}
          className={`${avatarFrameClass} cursor-zoom-in hover:scale-[1.03] hover:border-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan`}
        >
          {avatarContent}
        </button>
      ) : (
        <div className={avatarFrameClass}>{avatarContent}</div>
      )}

      {typeof connected === 'boolean' && (
        <span
          title={connected ? 'Connected' : 'Disconnected'}
          className={`pointer-events-none absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface-50 ${
            connected ? 'bg-emerald shadow-[0_0_8px_#10b981]' : 'bg-ink-dim'
          }`}
        />
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${name} profile picture`}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex flex-col items-center gap-3 rounded-2xl border border-cyan/35 bg-surface-50/95 p-5 shadow-[0_0_48px_rgba(0,240,255,0.18)]"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close enlarged profile picture"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink-muted transition hover:border-cyan/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div
                className={`mt-2 flex h-64 w-64 items-center justify-center overflow-hidden rounded-2xl border font-display text-7xl font-bold sm:h-80 sm:w-80 sm:text-8xl ${
                  highlight
                    ? 'border-cyan/70 bg-gradient-to-br from-cyan/25 to-surface-100 text-cyan shadow-cyan-glow'
                    : 'border-surface-300 bg-gradient-to-br from-surface-200 to-surface-100 text-ink'
                }`}
              >
                {showImage ? (
                  <img
                    src={avatarUrl}
                    alt={`${name} enlarged avatar`}
                    className="h-full w-full object-cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  initial
                )}
              </div>

              <p className="font-display text-base font-bold uppercase tracking-wider text-white">
                {name}
              </p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
