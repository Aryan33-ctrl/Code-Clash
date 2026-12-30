import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Copy,
  Check,
  Crown,
  Sparkles,
  Play,
  LogOut,
  CheckCircle2,
  Clock,
  Users,
  Cpu,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useMatchStore } from '../stores/matchStore';
import { useToastStore } from '../stores/toastStore';
import { useAudioStore } from '../stores/audioStore';
import PlayerAvatar from '../components/PlayerAvatar';
import EmptyState from '../components/EmptyState';

export default function LobbyPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const {
    room,
    contestStatus,
    lobbyFeed,
    fetchRoom,
    setReady,
    leaveRoom,
    loading,
    error,
  } = useRoomStore();
  const {
    contest,
    generateContest,
    approveContest,
    startMatch,
    fetchContestForHost,
  } = useMatchStore();
  const { play, setMusicMode } = useAudioStore();

  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');
  const pendingLeaveRef = useRef(null);

  useEffect(() => {
    setMusicMode('lobby');
  }, [setMusicMode]);

  useEffect(() => {
    fetchRoom(roomId).catch(() => {
      useToastStore.getState().push({
        title: 'Room Unavailable',
        message: 'Could not load that lobby.',
        variant: 'error',
      });
      navigate('/dashboard');
    });
  }, [roomId, fetchRoom, navigate]);

  useEffect(() => {
    if (pendingLeaveRef.current?.pathname === location.pathname) {
      clearTimeout(pendingLeaveRef.current.timer);
      pendingLeaveRef.current = null;
    }

    return () => {
      const currentRoom = useRoomStore.getState().room;
      if (currentRoom?.id !== roomId || currentRoom.status !== 'lobby') return;

      const timer = setTimeout(() => {
        if (window.location.pathname.startsWith('/match/')) return;
        useRoomStore.getState().leaveRoom().catch((err) => {
          useToastStore.getState().push({
            title: 'Could Not Leave Room',
            message: err.message || 'The room could not be closed.',
            variant: 'error',
          });
        });
      }, 0);
      pendingLeaveRef.current = { pathname: location.pathname, timer };
    };
  }, [roomId, location.pathname]);

  // Rehydrate contest review for host if lobby already has a contestId
  useEffect(() => {
    if (room?.contestId && room.host === user?.id && (!contest || contest.id !== room.contestId)) {
      fetchContestForHost(room.contestId);
    }
  }, [room?.contestId, room?.host, user?.id, contest, fetchContestForHost]);

  // Auto-enter arena when match starts
  useEffect(() => {
    if ((room?.status === 'starting' || room?.status === 'in_match') && room?.matchId) {
      play('matchStart');
      navigate(`/match/${room.matchId}`);
    }
  }, [room?.status, room?.matchId, navigate, play]);

  if (!room || loading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="skeleton h-28 w-full" />
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="skeleton h-72" />
          <div className="skeleton h-72" />
        </div>
      </section>
    );
  }

  const isHost =
    room.host === user?.id ||
    room.participants.find((p) => p.userId === user?.id)?.role === 'host';
  const me = room.participants.find((p) => p.userId === user?.id);

  const nonHostPlayers = room.participants.filter((p) => p.role !== 'host');
  const allPlayersReady =
    room.participants.length >= 2 &&
    nonHostPlayers.every((p) => p.ready) &&
    (nonHostPlayers.length > 0 || room.participants.every((p) => p.ready));

  const contestReady = Boolean(contest?.hostApproved || contestStatus?.hostApproved);
  const canStart = isHost && room.status === 'lobby' && allPlayersReady && contestReady;

  async function handleCopyCode() {
    play('click');
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      useToastStore.getState().push({
        title: 'Invite Code Copied',
        message: `Share code ${room.code} with challengers.`,
        variant: 'success',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMsg(`Room code: ${room.code}`);
    }
  }

  async function handleGenerate() {
    play('click');
    setBusy(true);
    setMsg('');
    try {
      await generateContest(room.id, useAi);
      play('ready');
      setMsg('Contest generated — inspect problems below and approve to lock.');
    } catch (err) {
      setMsg(err.message);
      play('submitFail');
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove() {
    if (!contest?.id) return;
    play('click');
    setBusy(true);
    setMsg('');
    try {
      await approveContest(contest.id);
      play('ready');
      setMsg('Contest locked! Players can ready up to start.');
    } catch (err) {
      setMsg(err.message);
      play('submitFail');
    } finally {
      setBusy(false);
    }
  }

  async function handleStart() {
    play('click');
    setBusy(true);
    setMsg('');
    try {
      const match = await startMatch(room.id);
      play('matchStart');
      navigate(`/match/${match.id}`);
    } catch (err) {
      setMsg(err.message);
      play('submitFail');
    } finally {
      setBusy(false);
    }
  }

  async function handleLeave() {
    play('click');
    await leaveRoom();
    navigate('/dashboard');
  }

  const emptySlots = Math.max(0, room.maxPlayers - room.participants.length);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 lg:py-10">
      {/* LOBBY HEADER */}
      <div className="hud-panel-cyan hud-corners p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-cyan/40 bg-cyan/10 px-2.5 py-0.5 font-hud text-[11px] font-bold uppercase tracking-widest text-cyan">
                <Radio className="h-3 w-3 animate-pulse" />
                {room.mode === 'duel' ? '1v1 Cyber Duel' : 'Free-For-All Arena'}
              </span>
              <span className="rounded border border-surface-300 bg-surface-100 px-2.5 py-0.5 font-mono text-[11px] uppercase text-ink-muted">
                Status: {room.status}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
              {room.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Room Invite Code Chip */}
            <div className="flex items-center gap-2 rounded-xl border border-accent/40 bg-surface/90 px-4 py-2">
              <div>
                <p className="font-hud text-[10px] font-bold uppercase tracking-widest text-ink-dim">
                  Invite Code
                </p>
                <p className="font-mono text-xl font-bold tracking-[0.25em] text-accent">
                  {room.code}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="btn-secondary ml-2 px-2.5 py-2 text-xs"
                title="Copy Invite Code"
              >
                {copied ? <Check className="h-4 w-4 text-emerald" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <button type="button" className="btn-danger text-xs" onClick={handleLeave}>
              <LogOut className="h-4 w-4" />
              Leave Lobby
            </button>
          </div>
        </div>
      </div>

      {(error || msg) && (
        <div className="mt-4 rounded-xl border border-cyan/35 bg-surface-100/90 px-4 py-3 text-sm text-ink">
          {error || msg}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* LEFT: PLAYER SLOTS & READY ACTION */}
        <div className="space-y-6 lg:col-span-6">
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Combatant Slots ({room.participants.length}/{room.maxPlayers})
                </h2>
              </div>
              <span className="text-xs text-ink-dim">Min 2 players to start</span>
            </div>

            <ul className="mt-4 space-y-2.5">
              {room.participants.map((p) => {
                const isMe = p.userId === user?.id;
                return (
                  <li
                    key={p.userId}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 transition ${
                      isMe
                        ? 'border-cyan/50 bg-cyan/5'
                        : 'border-surface-300/70 bg-surface/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        name={p.displayName}
                        avatarUrl={p.avatarUrl}
                        size="md"
                        connected={p.connected}
                        highlight={p.ready || p.role === 'host'}
                        enlargeable
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{p.displayName}</span>
                          {isMe && (
                            <span className="rounded bg-cyan/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan">
                              YOU
                            </span>
                          )}
                          {p.role === 'host' && (
                            <span className="inline-flex items-center gap-1 rounded bg-accent/15 px-1.5 py-0.5 font-hud text-[10px] font-bold uppercase text-accent">
                              <Crown className="h-3 w-3" /> Host
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-dim">
                          @{p.username} · {p.connected ? 'Online' : 'Reconnecting…'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-hud text-xs font-bold uppercase tracking-wider ${
                        p.ready
                          ? 'border-emerald/50 bg-emerald/15 text-emerald-soft'
                          : p.role === 'host'
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-surface-300 bg-surface-100 text-ink-dim'
                      }`}
                    >
                      {p.ready ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                        </>
                      ) : p.role === 'host' ? (
                        'Host Ready'
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" /> Not Ready
                        </>
                      )}
                    </span>
                  </li>
                );
              })}

              {Array.from({ length: emptySlots }).map((_, idx) => (
                <li
                  key={`empty-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-dashed border-surface-300/60 bg-surface/40 px-3.5 py-3 text-xs text-ink-dim"
                >
                  <span>Open Combatant Slot</span>
                  <span className="font-mono uppercase">Waiting for code {room.code}…</span>
                </li>
              ))}
            </ul>

            {me && room.status === 'lobby' && (
              <button
                type="button"
                className={`mt-5 w-full py-3 font-display uppercase tracking-wider ${
                  me.ready ? 'btn-secondary' : 'btn-primary'
                }`}
                onClick={() => setReady(!me.ready)}
              >
                {me.ready ? 'Cancel Ready State' : 'Lock In — Ready Up'}
              </button>
            )}
          </div>

          {/* Live Lobby Activity Feed */}
          <div className="hud-panel p-5">
            <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
              Lobby Activity Feed
            </h2>
            {lobbyFeed.length === 0 ? (
              <EmptyState
                compact
                icon={Radio}
                title="No room activity yet"
                description="Player joins and ready updates will appear here."
              />
            ) : (
              <ul className="mt-3 max-h-40 space-y-1.5 overflow-y-auto text-xs">
                {lobbyFeed.map((item) => (
                  <li key={item.id} className="flex items-center justify-between text-ink-muted">
                    <span>{item.text}</span>
                    <span className="font-mono text-[10px] text-ink-dim">
                      {new Date(item.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* RIGHT: CONTEST FORGE & HOST CONTROLS */}
        <div className="space-y-6 lg:col-span-6">
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-accent" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Contest Parameters
                </h2>
              </div>
              {contestReady && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald/40 bg-emerald/15 px-2 py-0.5 font-hud text-[11px] font-bold uppercase text-emerald-soft">
                  <ShieldCheck className="h-3.5 w-3.5" /> Locked
                </span>
              )}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-surface-300/70 bg-surface/70 p-3">
                <dt className="text-ink-dim uppercase font-hud tracking-wider">Difficulty</dt>
                <dd className="mt-1 font-display text-sm font-bold uppercase text-white">
                  {room.contestConfig?.difficulty}
                </dd>
              </div>
              <div className="rounded-lg border border-surface-300/70 bg-surface/70 p-3">
                <dt className="text-ink-dim uppercase font-hud tracking-wider">Duration</dt>
                <dd className="mt-1 font-display text-sm font-bold text-cyan">
                  {room.contestConfig?.durationMinutes} MIN
                </dd>
              </div>
              <div className="rounded-lg border border-surface-300/70 bg-surface/70 p-3">
                <dt className="text-ink-dim uppercase font-hud tracking-wider">Problems</dt>
                <dd className="mt-1 font-display text-sm font-bold text-accent">
                  {room.contestConfig?.problemCount}
                </dd>
              </div>
              <div className="rounded-lg border border-surface-300/70 bg-surface/70 p-3">
                <dt className="text-ink-dim uppercase font-hud tracking-wider">Topics</dt>
                <dd className="mt-1 truncate font-mono text-ink">
                  {(room.contestConfig?.topics || []).join(', ') || 'any'}
                </dd>
              </div>
            </dl>

            {isHost && room.status === 'lobby' ? (
              <div className="mt-5 space-y-4 border-t border-surface-300/60 pt-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-hud font-semibold uppercase tracking-wider text-ink-muted">
                    Problem Generator Source
                  </span>
                  <div className="flex rounded-lg border border-surface-300 bg-surface p-0.5">
                    <button
                      type="button"
                      onClick={() => setUseAi(true)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        useAi ? 'bg-cyan text-surface' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      AI + Fallback
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseAi(false)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        !useAi ? 'bg-cyan text-surface' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      Curated Bank
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-secondary w-full"
                  disabled={busy}
                  onClick={handleGenerate}
                >
                  <Sparkles className="h-4 w-4 text-cyan" />
                  {busy ? 'Forging Problems…' : contest ? 'Regenerate Contest' : 'Generate Contest'}
                </button>

                {contest && (
                  <div className="rounded-xl border border-surface-300 bg-surface/90 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-hud font-bold uppercase tracking-wider text-cyan">
                        {contest.problems?.length || 0} Problem(s) · {contest.generationSource}
                      </span>
                      <span className={contest.hostApproved ? 'text-emerald-soft' : 'text-accent'}>
                        {contest.hostApproved ? 'Approved' : 'Pending Approval'}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2 text-xs">
                      {(contest.problems || []).length === 0 ? (
                        <li className="list-none">
                          <EmptyState
                            compact
                            icon={Cpu}
                            title="No problems added"
                            description="Regenerate the contest to populate its problem list."
                          />
                        </li>
                      ) : (
                        (contest.problems || []).map((cp) => (
                          <li
                            key={cp.order}
                            className="flex items-center justify-between rounded-lg border border-surface-300/50 bg-surface-50 px-3 py-2"
                          >
                            <span className="font-medium text-white">
                              P{cp.order}. {cp.problem?.title || 'Problem'}
                            </span>
                            <span className="font-mono text-accent">
                              {cp.problem?.difficulty} · {cp.points} pts
                            </span>
                          </li>
                        ))
                      )}
                    </ul>

                    {!contest.hostApproved && (
                      <button
                        type="button"
                        className="btn-amber mt-4 w-full"
                        disabled={busy}
                        onClick={handleApprove}
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Approve & Lock Contest
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="btn-primary w-full py-3.5 font-display uppercase tracking-wider"
                  disabled={busy || !canStart}
                  onClick={handleStart}
                >
                  <Play className="h-4 w-4" />
                  Start Ranked Match
                </button>

                {!canStart && (
                  <p className="text-center text-xs text-ink-dim">
                    {!contestReady
                      ? 'Generate and approve a contest first.'
                      : room.participants.length < 2
                      ? 'Waiting for at least 2 players to join.'
                      : 'Waiting for all players to mark Ready.'}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-surface-300/70 bg-surface/70 p-4 text-xs text-ink-muted">
                {contestReady ? (
                  <p className="text-emerald-soft font-medium">
                    Contest approved by host! Mark Ready and prepare for deployment.
                  </p>
                ) : (
                  <p>
                    Waiting for host to forge and approve the contest…
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
