import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Trophy, Target, Award, Shield, Lock, History, LayoutDashboard, Swords } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import {
  getXpProgress,
  getLeague,
  computeMatchStats,
  computeAchievements,
} from '../lib/progression';
import PlayerAvatar from '../components/PlayerAvatar';
import LeagueBadge from '../components/LeagueBadge';
import EmptyState from '../components/EmptyState';

export default function ProfilePage() {
  const { user, fetchMe } = useAuthStore();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const userId = user?.id;
  const isTestProfile = user?.isTestProfile;

  useEffect(() => {
    let active = true;
    if (!userId) return undefined;
    setLoading(true);
    setHistory([]);
    setHistoryError('');

    if (!isTestProfile) {
      fetchMe();
    }

    const histReq = isTestProfile
      ? Promise.resolve([])
      : api.get('/matches/history').then(({ data }) => data?.data?.history || []);

    histReq
      .then((matches) => {
        if (active) setHistory(matches);
      })
      .catch((error) => {
        if (active) setHistoryError(error.message || 'Could not load your match history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, isTestProfile, fetchMe]);

  if (!user) return null;

  const xpInfo = getXpProgress(user.xp ?? 0, user.level ?? 1);
  const league = getLeague(user.rating ?? 1000);
  const stats = computeMatchStats(history);
  const achievements = computeAchievements(user, history);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      {/* IDENTITY HEADER */}
      <div className="hud-panel-cyan hud-corners p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <PlayerAvatar name={user.displayName || user.username} size="xl" highlight />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold uppercase text-white sm:text-3xl">
                  {user.displayName}
                </h1>
                <LeagueBadge rating={user.rating ?? 1000} showRating size="md" />
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                @{user.username}
                {user.createdAt && (
                  <> · Enlisted {new Date(user.createdAt).toLocaleDateString()}</>
                )}
              </p>

              <div className="mt-3 max-w-sm">
                <div className="flex justify-between text-xs">
                  <span className="font-hud font-bold uppercase tracking-wider text-cyan">
                    Level {xpInfo.level}
                  </span>
                  <span className="font-mono text-ink-muted">
                    {xpInfo.xp} / {xpInfo.nextXp} XP
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface border border-surface-300">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-deep via-cyan to-emerald-soft"
                    style={{ width: `${xpInfo.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/dashboard" className="btn-secondary text-xs">
              <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
            </Link>
            <Link to="/history" className="btn-secondary text-xs">
              <History className="h-3.5 w-3.5" /> History
            </Link>
          </div>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ProfileStat
          icon={Trophy}
          label="Matches / Wins"
          value={loading ? '…' : historyError ? '—' : `${stats.totalMatches} / ${stats.wins}`}
          sub={historyError ? 'Match data unavailable' : `Win Rate: ${stats.winRate}%`}
          color="cyan"
        />
        <ProfileStat
          icon={Target}
          label="Problems Solved"
          value={loading ? '…' : historyError ? '—' : stats.totalSolved}
          sub={historyError ? 'Match data unavailable' : `Total Score: ${stats.totalScore} pts`}
          color="emerald"
        />
        <ProfileStat
          icon={Shield}
          label="Competitive Rating"
          value={user.rating ?? 1000}
          sub={league.next ? `${league.pointsToNext} pts to ${league.next.name}` : 'Apex Tier'}
          color="amber"
        />
        <ProfileStat
          icon={Flame}
          label="Activity Streak"
          value={`${user.currentStreak ?? 0} days`}
          sub={`Best: ${user.bestStreak ?? 0} days`}
          color="amber"
        />
      </div>

      <div className="hud-panel mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent" />
            <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
              Recent Match Activity
            </h2>
          </div>
          <Link to="/history" className="text-xs text-cyan hover:underline">
            Full History
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="skeleton h-14" />
            <div className="skeleton h-14" />
          </div>
        ) : historyError ? (
          <p role="alert" className="mt-4 text-sm text-danger-soft">
            {historyError}
          </p>
        ) : history.length === 0 ? (
          <EmptyState
            compact
            className="mt-3 rounded-lg border border-surface-300/60 bg-surface/60"
            icon={Swords}
            title="Your coding journey starts here"
            description="Play your first match to see your results and progress."
            action={
              <Link to="/rooms/create" className="btn-secondary inline-flex text-xs">
                Create a Room
              </Link>
            }
          />
        ) : (
          <ul className="mt-4 space-y-2">
            {history.slice(0, 3).map((match) => (
              <li key={match.matchId}>
                <Link
                  to={`/match/${match.matchId}/results`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-300/60 bg-surface/70 px-3 py-2.5 transition hover:border-cyan/40"
                >
                  <span className="text-sm font-semibold text-white">
                    {match.mode === 'duel' ? '1v1 Cyber Duel' : 'Free-For-All'} · Rank #{match.rank ?? '—'}
                  </span>
                  <span className="font-mono text-xs text-cyan">
                    {match.score} pts · {match.finishedAt ? new Date(match.finishedAt).toLocaleDateString() : 'Completed'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ACHIEVEMENT COLLECTION */}
      <div className="hud-panel mt-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-bold uppercase text-white">
              Achievement Collection
            </h2>
          </div>
          <span className="font-mono text-xs text-cyan">
            {loading
              ? 'Loading…'
              : historyError
              ? 'Unavailable'
              : `${achievements.filter((a) => a.unlocked).length} / ${achievements.length} Unlocked`}
          </span>
        </div>

        {loading ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
            <div className="skeleton h-28" />
          </div>
        ) : historyError ? (
          <p role="alert" className="mt-4 text-sm text-danger-soft">
            {historyError}
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-4 transition ${
                  a.unlocked
                    ? 'border-accent/50 bg-accent/10 shadow-amber-glow'
                    : 'border-surface-300/60 bg-surface/60 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-hud text-sm font-bold uppercase text-white">{a.title}</span>
                  {a.unlocked ? (
                    <Shield className="h-4 w-4 text-accent" />
                  ) : (
                    <Lock className="h-4 w-4 text-ink-dim" />
                  )}
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">{a.description}</p>
                <div className="mt-3 flex items-center justify-between font-mono text-[11px]">
                  <span className={a.unlocked ? 'text-emerald-soft' : 'text-ink-dim'}>
                    {a.unlocked ? 'UNLOCKED' : 'LOCKED'}
                  </span>
                  <span className="text-cyan">{a.progress}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ProfileStat({ icon: Icon, label, value, sub, color }) {
  const cls =
    color === 'amber'
      ? 'text-accent'
      : color === 'emerald'
      ? 'text-emerald-soft'
      : 'text-cyan';

  return (
    <div className="hud-panel p-5">
      <div className="flex items-center gap-1.5 text-ink-dim">
        <Icon className={`h-4 w-4 ${cls}`} />
        <span className="font-hud text-xs font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className={`mt-2 font-display text-2xl font-bold ${cls}`}>{value}</p>
      <p className="mt-1 text-xs text-ink-dim">{sub}</p>
    </div>
  );
}
