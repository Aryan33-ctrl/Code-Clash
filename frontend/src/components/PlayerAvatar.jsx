export default function PlayerAvatar({
  name = 'Player',
  size = 'md',
  connected,
  highlight = false,
}) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-xl',
    xl: 'h-20 w-20 text-3xl',
  };

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`flex items-center justify-center rounded-xl border font-display font-bold transition ${
          sizes[size] || sizes.md
        } ${
          highlight
            ? 'border-cyan/70 bg-gradient-to-br from-cyan/25 to-surface-100 text-cyan shadow-cyan-glow'
            : 'border-surface-300 bg-gradient-to-br from-surface-200 to-surface-100 text-ink'
        }`}
      >
        {initial}
      </div>
      {typeof connected === 'boolean' && (
        <span
          title={connected ? 'Connected' : 'Disconnected'}
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface-50 ${
            connected ? 'bg-emerald shadow-[0_0_8px_#10b981]' : 'bg-ink-dim'
          }`}
        />
      )}
    </div>
  );
}
