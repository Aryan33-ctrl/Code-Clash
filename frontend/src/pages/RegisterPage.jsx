import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useAudioStore } from '../stores/audioStore';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error } = useAuthStore();
  const { play } = useAudioStore();

  const [form, setForm] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    confirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setSlowLoading(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlowLoading(true), 4000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  function update(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    play('click');
    setLocalError('');

    const uname = form.username.trim().toLowerCase();
    if (!uname || !form.email.trim() || !form.password) {
      setLocalError('Username, email, and password are required');
      play('submitFail');
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/.test(uname)) {
      setLocalError('Username must be 3–24 characters (lowercase letters, numbers, underscores)');
      play('submitFail');
      return;
    }
    if (form.password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      play('submitFail');
      return;
    }
    if (form.password !== form.confirm) {
      setLocalError('Passwords do not match');
      play('submitFail');
      return;
    }

    try {
      const result = await register({
        username: uname,
        email: form.email.trim(),
        password: form.password,
        displayName: form.displayName.trim() || undefined,
      });
      play('ready');
      if (result?.verificationRequired === false && result?.user) {
        navigate('/dashboard');
      } else {
        navigate('/verify-email', { state: { email: form.email.trim() } });
      }
    } catch {
      play('submitFail');
    }
  }

  const displayError = localError || error;

  return (
    <section className="relative mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="hud-panel-cyan hud-corners p-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan/40 bg-cyan/10">
            <UserPlus className="h-5 w-5 text-cyan" />
          </div>
          <div>
            <p className="font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">
              New Challenger
            </p>
            <h1 className="font-display text-xl font-bold uppercase text-white">
              Create Combat Profile
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {displayError && (
            <div className="rounded-lg border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger-soft">
              {displayError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="username" className="label-hud">
                Username
              </label>
              <input
                id="username"
                className="input"
                autoComplete="username"
                placeholder="cyber_dev"
                value={form.username}
                onChange={update('username')}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="displayName" className="label-hud">
                Callsign <span className="text-ink-dim">(opt)</span>
              </label>
              <input
                id="displayName"
                className="input"
                autoComplete="nickname"
                placeholder="Nova"
                value={form.displayName}
                onChange={update('displayName')}
                disabled={isLoading}
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="label-hud">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input"
              autoComplete="email"
              placeholder="player@domain.com"
              value={form.email}
              onChange={update('email')}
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
                autoComplete="new-password"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={update('password')}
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

          <div>
            <label htmlFor="confirm" className="label-hud">
              Confirm Password
            </label>
            <input
              id="confirm"
              type={showPassword ? 'text' : 'password'}
              className="input"
              autoComplete="new-password"
              placeholder="Repeat password"
              value={form.confirm}
              onChange={update('confirm')}
              disabled={isLoading}
            />
          </div>

          <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
            {isLoading ? (slowLoading ? 'Waking up server…' : 'Deploying Profile…') : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
          {slowLoading && (
            <p className="text-center text-[11px] text-ink-muted">
              Server is waking up or retrying connection, please wait…
            </p>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Already enlisted?{' '}
          <Link to="/login" className="font-semibold text-cyan hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
