import { Sparkles } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Sparkles,
  title,
  description,
  action,
  compact = false,
  className = '',
}) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center text-center ${
        compact
          ? 'gap-1.5 px-3 py-5'
          : 'hud-panel hud-corners gap-2 px-5 py-8 sm:px-8 sm:py-10'
      } ${className}`}
    >
      <Icon aria-hidden="true" className={`text-cyan ${compact ? 'h-5 w-5' : 'h-9 w-9'}`} />
      <h3 className={`font-display font-bold uppercase text-white ${compact ? 'text-xs' : 'text-base'}`}>
        {title}
      </h3>
      <p className={`max-w-md text-ink-muted ${compact ? 'text-xs' : 'text-sm'}`}>
        {description}
      </p>
      {action && <div className={compact ? 'mt-1' : 'mt-2'}>{action}</div>}
    </div>
  );
}
