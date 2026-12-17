import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, ArrowRight, KeyRound } from 'lucide-react';
import { useRoomStore } from '../stores/roomStore';
import { useAudioStore } from '../stores/audioStore';

export default function JoinRoomPage() {
  const navigate = useNavigate();
  const { joinRoom, loading, error } = useRoomStore();
  const { play } = useAudioStore();

  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    play('click');
    setLocalError('');
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 4) {
      setLocalError('Enter a valid room invite code (4–8 characters).');
      play('submitFail');
      return;
    }
    try {
      const room = await joinRoom(cleaned);
      navigate(`/rooms/${room.id}`);
    } catch (err) {
      setLocalError(err.message || 'Could not join room');
      play('submitFail');
    }
  }

  const displayError = localError || error;

  return (
    <section className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="hud-panel-cyan hud-corners p-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan/40 bg-cyan/10">
            <KeyRound className="h-5 w-5 text-cyan" />
          </div>
          <div>
            <p className="font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-cyan">
              Lobby Infiltration
            </p>
            <h1 className="font-display text-xl font-bold uppercase text-white">
              Join Private Arena
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Enter the 6-character invite code shared by your match host.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {displayError && (
            <div className="rounded-lg border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs text-danger-soft">
              {displayError}
            </div>
          )}

          <div>
            <label htmlFor="invite-code" className="label-hud">
              Invite Code
            </label>
            <input
              id="invite-code"
              className="input text-center font-mono text-2xl font-bold tracking-[0.35em] uppercase text-cyan"
              placeholder="ABC123"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              maxLength={8}
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full py-3 font-display uppercase tracking-wider"
            disabled={loading || !code.trim()}
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Connecting…' : 'Enter Lobby'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Want to host instead?{' '}
          <Link to="/rooms/create" className="font-semibold text-cyan hover:underline">
            Create a room
          </Link>
        </p>
      </div>
    </section>
  );
}
