import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, MailCheck } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useAudioStore } from '../stores/audioStore';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const verifyEmail = useAuthStore((state) => state.verifyEmail);
  const resendVerification = useAuthStore((state) => state.resendVerification);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const { play } = useAudioStore();

  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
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

  async function handleVerify(event) {
    event.preventDefault();
    setLocalError('');
    setNotice('');
    try {
      await verifyEmail({ email: email.trim(), code });
      play('ready');
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err.message || 'Email verification failed');
      play('submitFail');
    }
  }

  async function handleResend() {
    setLocalError('');
    setNotice('');
    try {
      const result = await resendVerification(email.trim());
      setNotice(result.message);
    } catch (err) {
      setLocalError(err.message || 'Could not request a verification email');
    }
  }

  const displayError = localError || error;

  return (
    <section className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="hud-panel-cyan hud-corners p-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan/40 bg-cyan/10">
            <MailCheck className="h-5 w-5 text-cyan" />
          </div>
          <div>
            <p className="font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">
              Verify Identity
            </p>
            <h1 className="font-display text-xl font-bold uppercase text-white">
              Check Your Email
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Enter the six-digit code sent to your email before it expires.
        </p>

        {displayError && (
          <div className="mt-4 rounded-lg border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs text-danger-soft">
            {displayError}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-lg border border-emerald/40 bg-emerald/10 px-3.5 py-2.5 text-xs text-emerald-soft">
            {notice}
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label htmlFor="verification-email" className="label-hud">
              Email
            </label>
            <input
              id="verification-email"
              type="email"
              className="input"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="verification-code" className="label-hud">
              Verification Code
            </label>
            <input
              id="verification-code"
              className="input text-center font-mono text-2xl tracking-[0.4em]"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={isLoading}
            />
          </div>

          <button type="submit" className="btn-primary w-full py-3" disabled={isLoading}>
            {isLoading ? (slowLoading ? 'Waking up server…' : 'Verifying…') : 'Verify Email'}
            <ArrowRight className="h-4 w-4" />
          </button>
          {slowLoading && (
            <p className="text-center text-[11px] text-ink-muted">
              Server is waking up or retrying connection, please wait…
            </p>
          )}
        </form>

        <button
          type="button"
          className="btn-secondary mt-3 w-full py-2.5 text-sm"
          onClick={handleResend}
          disabled={isLoading || !email.trim()}
        >
          Resend Verification Code
        </button>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Already verified?{' '}
          <Link to="/login" className="font-semibold text-cyan hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
