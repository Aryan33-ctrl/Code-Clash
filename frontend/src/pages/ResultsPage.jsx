import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Trophy,
  RotateCcw,
  LayoutDashboard,
  History,
  Zap,
  Award,
  Clock,
  CheckCircle2,
  Shield,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useMatchStore } from '../stores/matchStore';
import { useRoomStore } from '../stores/roomStore';
import { useAudioStore } from '../stores/audioStore';
import { useToastStore } from '../stores/toastStore';
import { computeAchievements, getXpProgress } from '../lib/progression';
import PlayerAvatar from '../components/PlayerAvatar';
import EmptyState from '../components/EmptyState';

export default function ResultsPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user, fetchMe } = useAuthStore();
  const { match, fetchMatch } = useMatchStore();
  const { createRoom } = useRoomStore();
  const { play, setMusicMode } = useAudioStore();

  const [history, setHistory] = useState([]);
  const [rematchBusy, setRematchBusy] = useState(false);
  const playedAudioRef = useRef(false);

  useEffect(() => {
    setMusicMode('lobby');
  }, [setMusicMode]);

  const userId = user?.id;
  const isTestProfile = user?.isTestProfile;

  useEffect(() => {
    fetchMatch(matchId).catch(() => navigate('/dashboard'));
    if (userId && !isTestProfile) {
      fetchMe();
      api
        .get('/matches/history')
        .then(({ data }) => setHistory(data.data.history || []))
        .catch(() => {});
    }
  }, [matchId, fetchMatch, fetchMe, navigate, userId, isTestProfile]);

  const participants = match?.participants || [];
  const me = participants.find((p) => p.userId === user?.id);
  const winner = participants[0];
  const second = participants[1];

  const isDraw =
    participants.length >= 2 &&
    winner &&
    second &&
    winner.score === second.score &&
    winner.penaltySeconds === second.penaltySeconds;
  const isWinner = !isDraw && me?.rank === 1;

  useEffect(() => {
    if (match?.status === 'finished' && !playedAudioRef.current) {
      playedAudioRef.current = true;
      if (isWinner) play('victory');
      else if (me) play('defeat');
    }
  }, [match?.status, isWinner, me, play]);

  async function handleRematch() {
    play('click');
    if (!match) return;
    setRematchBusy(true);
    try {
      const room = await createRoom({
        name: `Rematch · ${match.mode === 'duel' ? '1v1 Duel' : 'FFA'}`,
        mode: match.mode || 'duel',
        maxPlayers: Math.max(2, participants.length || 2),
        durationMinutes: match.durationMinutes || 30,
        problemCount: match.problemIds?.length || 1,
      });
      navigate(`/rooms/${room.id}`);
    } catch (err) {
      useToastStore.getState().push({
        title: 'Rematch Failed',
        message: err.message || 'Could not create rematch lobby.',
        variant: 'error',
      });
    } finally {
      setRematchBusy(false);
    }
  }

  if (!match) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="skeleton h-40 w-full" />
        <div className="mt-6 skeleton h-64 w-full" />
      </section>
    );
  }

  const xpInfo = user ? getXpProgress(user.xp ?? 0, user.level ?? 1) : null;
  const achievements = computeAchievements(user, history).filter((a) => a.unlocked);

  const bannerTone = isDraw
    ? 'border-cyan/50 from-cyan/15 via-surface-100 to-surface-50'
    : isWinner
    ? 'border-accent/60 from-accent/20 via-surface-100 to-surface-50 shadow-amber-glow'
    : 'border-surface-300 from-surface-100 to-surface-50';

  const outcomeTitle = isDraw ? 'DEADLOCK — DRAW' : isWinner ? 'VICTORY ACHIEVED' : 'MATCH COMPLETE';

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      {/* OUTCOME BANNER */}
      <div className={`hud-panel hud-corners bg-gradient-to-br p-7 text-center ${bannerTone}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/40 bg-accent/15">
          <Trophy className={`h-7 w-7 ${isWinner ? 'text-accent' : 'text-cyan'}`} />
        </div>
        <p className="mt-4 font-hud text-xs font-bold uppercase tracking-[0.25em] text-cyan">
          {match.mode === 'duel' ? '1v1 Cyber Duel' : 'Free-For-All Arena'} ·{' '}
          {match.finishedAt ? new Date(match.finishedAt).toLocaleString() : match.status}
        </p>
        <h1 className="mt-2 font-display text-3xl font-black uppercase text-white sm:text-4xl">
          {outcomeTitle}
        </h1>
        {winner && !isDraw && (
          <p className="mt-2 text-sm text-ink-muted">
            Champion: <strong className="text-accent">{winner.displayName}</strong> · {winner.score} pts (
            {winner.problemsSolved} solved)
          </p>
        )}
      </div>

      {/* PERSONAL TELEMETRY */}
      {me && (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <StatTile icon={Trophy} label="Final Rank" value={`#${me.rank ?? '—'}`} accent="amber" />
          <StatTile icon={Zap} label="XP Gained" value={`+${me.xpEarned || 0}`} accent="cyan" />
          <StatTile
            icon={Shield}
            label="Rating Delta"
            value={`${me.ratingDelta >= 0 ? '+' : ''}${me.ratingDelta || 0}`}
            accent={me.ratingDelta >= 0 ? 'emerald' : 'danger'}
          />
          <StatTile
            icon={Clock}
            label="Solved / Pen"
            value={`${me.problemsSolved} · ${me.penaltySeconds}s`}
            accent="cyan"
          />
        </div>
      )}

      {/* LEVEL PROGRESSION BAR */}
      {xpInfo && (
        <div className="hud-panel mt-6 p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-hud font-bold uppercase tracking-widest text-cyan">
              Level {xpInfo.level} Progression
            </span>
            <span className="font-mono text-ink-muted">
              {xpInfo.xp} / {xpInfo.nextXp} XP ({xpInfo.percent}%)
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-surface border border-surface-300">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-deep via-cyan to-emerald-soft transition-all duration-700"
              style={{ width: `${xpInfo.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* FINAL STANDINGS TABLE */}
      <div className="hud-panel mt-6 overflow-hidden">
        <div className="border-b border-surface-300/70 px-5 py-3">
          <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
            Final Standings
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-300/60 bg-surface/60 font-hud text-xs uppercase tracking-wider text-ink-dim">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Combatant</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Solved</th>
                <th className="px-4 py-3">Penalty</th>
                <th className="px-4 py-3">Elo Δ</th>
                <th className="px-4 py-3">XP</th>
              </tr>
            </thead>
            <tbody>
              {participants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-3">
                    <EmptyState
                      compact
                      icon={Trophy}
                      title="No standings available"
                      description="Final player results could not be found for this match."
                    />
                  </td>
                </tr>
              ) : participants.map((p) => {
                const isMe = p.userId === user?.id;
                return (
                  <tr
                    key={p.userId}
                    className={`border-b border-surface-300/40 ${
                      isMe ? 'bg-cyan/10' : 'hover:bg-surface-100/50'
                    }`}
                  >
                    <td className="px-4 py-3 font-display font-bold text-accent">#{p.rank ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          name={p.displayName}
                          avatarUrl={p.avatarUrl}
                          size="sm"
                          highlight={isMe}
                          enlargeable
                        />
                        <span className="font-semibold text-white">{p.displayName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-cyan">{p.score}</td>
                    <td className="px-4 py-3">{p.problemsSolved}</td>
                    <td className="px-4 py-3 font-mono text-ink-muted">{p.penaltySeconds}s</td>
                    <td
                      className={`px-4 py-3 font-mono font-semibold ${
                        p.ratingDelta >= 0 ? 'text-emerald-soft' : 'text-danger-soft'
                      }`}
                    >
                      {p.ratingDelta >= 0 ? '+' : ''}
                      {p.ratingDelta}
                    </td>
                    <td className="px-4 py-3 font-mono text-accent">+{p.xpEarned || 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* UNLOCKED MILESTONES */}
      <div className="hud-panel mt-6 p-5">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-accent" />
            <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
              Unlocked Achievements
            </h2>
          </div>
          {achievements.length === 0 ? (
            <EmptyState
              compact
              icon={Award}
              title="No achievements unlocked"
              description="Keep competing to earn your first milestone."
              className="mt-2 rounded-lg border border-surface-300/60 bg-surface/60"
            />
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {achievements.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent-soft"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {a.title}
                </span>
              ))}
            </div>
          )}
      </div>

      {/* ACTIONS */}
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleRematch}
          disabled={rematchBusy}
          className="btn-amber"
        >
          <RotateCcw className="h-4 w-4" />
          {rematchBusy ? 'Creating Rematch…' : 'Rematch Lobby'}
        </button>
        <Link to="/dashboard" onClick={() => play('click')} className="btn-primary">
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </Link>
        <Link to="/history" onClick={() => play('click')} className="btn-secondary">
          <History className="h-4 w-4" />
          Match History
        </Link>
      </div>
    </section>
  );
}

function StatTile({ icon: Icon, label, value, accent }) {
  const color =
    accent === 'amber'
      ? 'text-accent'
      : accent === 'emerald'
      ? 'text-emerald-soft'
      : accent === 'danger'
      ? 'text-danger-soft'
      : 'text-cyan';

  return (
    <div className="hud-panel p-4">
      <div className="flex items-center gap-1.5 text-ink-dim">
        <Icon className={`h-3.5 w-3.5 ${color}`} />
        <span className="font-hud text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <p className={`mt-1.5 font-display text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
