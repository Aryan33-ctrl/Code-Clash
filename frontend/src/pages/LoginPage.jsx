import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, Terminal, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useAudioStore } from '../stores/audioStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginWithTestProfile, isLoading, error } = useAuthStore();
  const { play } = useAudioStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 4000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  async function handleSubmit(e) {
    e.preventDefault();
    play('click');
    setLocalError('');
    if (!identifier.trim() || !password) {
      setLocalError('Email/username and password are required');
      play('submitFail');
      return;
    }
    try {
      await login({ identifier: identifier.trim(), password });
      play('ready');
      navigate('/dashboard');
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify-email', {
          state: {
            email: identifier.includes('@') ? identifier.trim() : '',
            notice: 'Please verify your email with the 6-digit code sent to your inbox, or request a new code below.',
          },
        });
      }
      play('submitFail');
    }
  }

  function handleTestProfile() {
    play('click');
    loginWithTestProfile();
    navigate('/dashboard');
  }

  const displayError = localError || error;

  return (
    <section className="relative mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="hud-panel-cyan hud-corners p-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan/40 bg-cyan/10">
            <ShieldCheck className="h-5 w-5 text-cyan" />
          </div>
          <div>
            <p className="font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">
              Operator Access
            </p>
            <h1 className="font-display text-xl font-bold uppercase text-white">
              Sign In to Arena
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {displayError && (
            <div className="rounded-lg border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger-soft">
              {displayError}
            </div>
          )}

          <div>
            <label htmlFor="identifier" className="label-hud">
              Email or Username
            </label>
            <input
              id="identifier"
              className="input"
              autoComplete="username"
              placeholder="handle or email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="password" className="label-hud">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input pr-10"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
            {isLoading ? (slowLoading ? 'Waking up server…' : 'Authenticating…') : 'Enter Arena'}
            <ArrowRight className="h-4 w-4" />
          </button>
          {slowLoading && (
            <p className="text-center text-[11px] text-ink-muted">
              Server is waking up or retrying connection, please wait…
            </p>
          )}
        </form>

        {import.meta.env.DEV && (
          <div className="mt-5 rounded-lg border border-surface-300/70 bg-surface/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-accent">
              <Terminal className="h-3.5 w-3.5" />
              Dev Offline Preview Profile
            </div>
            <p className="mt-1 text-[11px] text-ink-dim">
              Inspects UI screens without backend auth. Real rooms & matches require a live account.
            </p>
            <button
              type="button"
              className="btn-secondary mt-3 w-full py-2 text-xs"
              onClick={handleTestProfile}
            >
              Continue with Dev Profile
            </button>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-ink-muted">
          New challenger?{' '}
          <Link to="/register" className="font-semibold text-cyan hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
