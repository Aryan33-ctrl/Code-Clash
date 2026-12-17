import { X, CheckCircle2, AlertTriangle, Info, Trophy, ShieldAlert } from 'lucide-react';
import { useToastStore } from '../stores/toastStore';

const STYLES = {
  info: 'border-cyan/40 bg-surface-50/95 text-ink',
  success: 'border-emerald/50 bg-surface-50/95 text-emerald-soft',
  warning: 'border-accent/50 bg-surface-50/95 text-accent-soft',
  error: 'border-danger/50 bg-surface-50/95 text-danger-soft',
  achievement: 'border-accent/70 bg-gradient-to-r from-surface-100 to-surface-50 text-accent-soft shadow-amber-glow',
};

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: ShieldAlert,
  achievement: Trophy,
};

export default function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((t) => {
        const Icon = ICONS[t.variant] || Info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 backdrop-blur-md shadow-hud animate-slide-up ${
              STYLES[t.variant] || STYLES.info
            }`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="font-hud text-sm font-bold tracking-wide text-ink">{t.title}</p>}
              {t.message && <p className="mt-0.5 text-xs text-ink-muted">{t.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-ink-dim hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
