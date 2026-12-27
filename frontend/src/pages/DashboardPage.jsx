import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Swords,
  PlusSquare,
  LogIn,
  Flame,
  Trophy,
  Zap,
  Target,
  Award,
  ChevronRight,
  Bell,
  History,
  Shield,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useToastStore } from '../stores/toastStore';
import { useAudioStore } from '../stores/audioStore';
import EmptyState from '../components/EmptyState';
import {
  getXpProgress,
  getLeague,
  computeMatchStats,
  computeAchievements,
} from '../lib/progression';
import PlayerAvatar from '../components/PlayerAvatar';
import LeagueBadge from '../components/LeagueBadge';
import ContributionHeatmap from '../components/ContributionHeatmap';

const dashboardCache = {
  userId: null,
  history: [],
  leaders: [],
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, fetchMe } = useAuthStore();
  const { createRoom } = useRoomStore();
  const { notifications } = useToastStore();
  const { play, setMusicMode } = useAudioStore();

  const hasWarmCache = Boolean(user?.id && dashboardCache.userId === user.id);

  const [history, setHistory] = useState(() => (hasWarmCache ? dashboardCache.history : []));
  const [leaders, setLeaders] = useState(() => (hasWarmCache ? dashboardCache.leaders : []));
  const [loadingData, setLoadingData] = useState(() => !hasWarmCache);
  const [historyError, setHistoryError] = useState('');
  const [leadersError, setLeadersError] = useState('');
  const [quickBusy, setQuickBusy] = useState(false);

  useEffect(() => {
    setMusicMode('lobby');
  }, [setMusicMode]);

  const userId = user?.id;
  const isTestProfile = user?.isTestProfile;

  useEffect(() => {
    let active = true;
    if (!userId) return undefined;

    const isWarm = dashboardCache.userId === userId;
    if (!isWarm) {
      setLoadingData(true);
      setHistory([]);
      setLeaders([]);
    }
    setHistoryError('');
    setLeadersError('');

    if (!isTestProfile) {
      fetchMe();
    }

    Promise.all([
      isTestProfile
        ? Promise.resolve({ history: [] })
        : api
            .get('/matches/history?limit=365')
            .then(({ data }) => ({ history: data?.data?.history || [] }))
            .catch((error) => ({ error: error.message || 'Could not load recent matches.' })),
      api
        .get('/stats/leaderboard?limit=5')
        .then(({ data }) => {
          const payload = data?.data || {};
          return payload.available === false
            ? { error: 'Leaderboard data is currently unavailable.' }
            : { leaders: payload.players || [] };
        })
        .catch((error) => ({ error: error.message || 'Could not load the leaderboard.' })),
    ])
      .then(([histRes, lbRes]) => {
        if (!active) return;
        dashboardCache.userId = userId;
        if (histRes.error) {
          setHistoryError(histRes.error);
        } else {
          dashboardCache.history = histRes.history;
          setHistory(histRes.history);
        }
        if (lbRes.error) {
          setLeadersError(lbRes.error);
        } else {
          dashboardCache.leaders = lbRes.leaders;
          setLeaders(lbRes.leaders);
        }
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [userId, isTestProfile, fetchMe]);

  async function handleQuickDuel() {
    play('click');
    if (user?.isTestProfile) {
      useToastStore.getState().push({
        title: 'Account Required',
        message: 'Quick Play requires a real signed-in account connected to the backend.',
        variant: 'warning',
      });
      return;
    }
    setQuickBusy(true);
    try {
      const room = await createRoom({
        name: `${user.displayName || user.username}'s Quick Duel`,
        mode: 'duel',
        maxPlayers: 2,
        difficulty: 'mixed',
        problemCount: 1,
        durationMinutes: 20,
        topics: ['arrays', 'strings'],
      });
      play('matchFound');
      navigate(`/rooms/${room.id}`);
    } catch (err) {
      useToastStore.getState().push({
        title: 'Quick Play Unavailable',
        message: err.message || 'Could not create quick duel room.',
        variant: 'error',
      });
    } finally {
      setQuickBusy(false);
    }
  }

  if (!user) return null;

  const xpInfo = getXpProgress(user.xp ?? 0, user.level ?? 1);
  const league = getLeague(user.rating ?? 1000);
  const stats = computeMatchStats(history);
  const achievements = computeAchievements(user, history);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // Derived daily/session milestones from real user stats
  const quests = [
    {
      id: 'q-streak',
      title: 'Keep the Circuit Alive',
      desc: 'Play a match today to extend your daily streak.',
      progress: (user.currentStreak || 0) > 0 ? 1 : 0,
      target: 1,
      reward: '+Streak',
    },
    {
      id: 'q-solve',
      title: 'Problem Eliminator',
      desc: 'Solve 3 ranked/duel problems.',
      progress: Math.min(3, stats.totalSolved),
      target: 3,
      reward: 'Badge Progress',
    },
    {
      id: 'q-win',
      title: 'Claim Victory',
      desc: 'Finish #1 in any multiplayer arena match.',
      progress: Math.min(1, stats.wins),
      target: 1,
      reward: '+25 Win XP',
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 lg:py-10">
      {user.isTestProfile && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-xs text-accent-soft">
          <span>
            Viewing with <strong>Dev Preview Profile</strong>. Room creation, judging, and leaderboard
            updates require a registered account.
          </span>
          <Link to="/register" className="btn-amber py-1.5 text-xs">
            Create Real Account
          </Link>
        </div>
      )}

      {/* TOP COMMAND BANNER */}
      <div className="hud-panel-cyan hud-corners p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <PlayerAvatar
              name={user.displayName || user.username}
              avatarUrl={user.avatarUrl}
              size="xl"
              highlight
              enlargeable
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold uppercase text-white sm:text-3xl">
                  {user.displayName || user.username}
                </h1>
                <LeagueBadge rating={user.rating ?? 1000} showRating size="md" />
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                @{user.username} · Level {xpInfo.level} Combatant
                {league.next && (
                  <span className="ml-2 text-xs text-ink-dim">
                    ({league.pointsToNext} pts to {league.next.name})
                  </span>
                )}
              </p>

              {/* XP Progress Bar */}
              <div className="mt-3 max-w-md">
                <div className="flex justify-between text-xs">
                  <span className="font-hud font-semibold uppercase tracking-wider text-cyan">
                    XP Progression
                  </span>
                  <span className="font-mono text-ink-muted">
                    {xpInfo.xp} / {xpInfo.nextXp} XP ({xpInfo.percent}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface border border-surface-300">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-deep via-cyan to-emerald-soft transition-all duration-700"
                    style={{ width: `${xpInfo.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Stat Readouts */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <HudStat icon={Zap} label="Rating" value={user.rating ?? 1000} color="cyan" />
            <HudStat icon={Flame} label="Streak" value={`${user.currentStreak ?? 0}d`} color="amber" />
            <HudStat
              icon={Trophy}
              label="Wins"
              value={loadingData ? '…' : historyError ? '—' : stats.wins}
              color="emerald"
            />
            <HudStat
              icon={Target}
              label="Win Rate"
              value={loadingData ? '…' : historyError ? '—' : `${stats.winRate}%`}
              color="cyan"
            />
          </div>
        </div>
      </div>

      {/* PRIMARY GAME ACTIONS */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={handleQuickDuel}
          disabled={quickBusy}
          className="hud-panel-amber group flex flex-col justify-between p-5 text-left transition hover:-translate-y-0.5 hover:border-accent"
        >
          <div className="flex items-center justify-between">
            <span className="rounded bg-accent/15 px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-widest text-accent">
              Instant Deploy
            </span>
            <Swords className="h-5 w-5 text-accent transition group-hover:scale-110" />
          </div>
          <div className="mt-4">
            <h2 className="font-display text-lg font-bold uppercase text-white">
              {quickBusy ? 'Deploying…' : 'Quick Play 1v1'}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Spin up a 20m 1v1 duel room immediately and get an invite code.
            </p>
          </div>
        </button>

        <Link
          to="/rooms/create"
          onClick={() => play('click')}
          className="hud-panel-cyan group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-cyan"
        >
          <div className="flex items-center justify-between">
            <span className="rounded bg-cyan/15 px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-widest text-cyan">
              Host Match
            </span>
            <PlusSquare className="h-5 w-5 text-cyan transition group-hover:scale-110" />
          </div>
          <div className="mt-4">
            <h2 className="font-display text-lg font-bold uppercase text-white">Create Room</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Configure 1v1 or FFA, topics, difficulty, and AI contest rules.
            </p>
          </div>
        </Link>

        <Link
          to="/rooms/join"
          onClick={() => play('click')}
          className="hud-panel group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-emerald/60"
        >
          <div className="flex items-center justify-between">
            <span className="rounded bg-emerald/15 px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-widest text-emerald-soft">
              Enter Code
            </span>
            <LogIn className="h-5 w-5 text-emerald-soft transition group-hover:scale-110" />
          </div>
          <div className="mt-4">
            <h2 className="font-display text-lg font-bold uppercase text-white">Join Room</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Input a 6-character lobby code to challenge friends live.
            </p>
          </div>
        </Link>

        <Link
          to="/leaderboard"
          onClick={() => play('click')}
          className="hud-panel group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-cyan/50"
        >
          <div className="flex items-center justify-between">
            <span className="rounded bg-surface-200 px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-widest text-ink-muted">
              Rankings
            </span>
            <Trophy className="h-5 w-5 text-accent-soft transition group-hover:scale-110" />
          </div>
          <div className="mt-4">
            <h2 className="font-display text-lg font-bold uppercase text-white">Leaderboard</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Inspect global Elo standings and league leaders.
            </p>
          </div>
        </Link>
      </div>

      {/* MAIN GRID: QUESTS, RECENT MATCHES, LEADERBOARD, ACHIEVEMENTS, NOTIFICATIONS */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left 8 cols */}
        <div className="space-y-6 lg:col-span-8">
          {/* Active Directives / Quests */}
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-cyan" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Combat Directives
                </h2>
              </div>
              <span className="text-[11px] text-ink-dim">Synced with live match stats</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {quests.map((q) => {
                const done = q.progress >= q.target;
                const pct = Math.round((q.progress / q.target) * 100);
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-3.5 ${
                      done
                        ? 'border-emerald/40 bg-emerald/5'
                        : 'border-surface-300/70 bg-surface/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{q.title}</span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald" />}
                    </div>
                    <p className="mt-1 text-[11px] text-ink-dim">{q.desc}</p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-200">
                      <div
                        className={`h-full rounded-full ${done ? 'bg-emerald' : 'bg-cyan'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-muted">
                      <span>
                        {q.progress}/{q.target}
                      </span>
                      <span className="text-accent">{q.reward}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Matches */}
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-accent" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Recent Matches
                </h2>
              </div>
              <Link to="/history" className="flex items-center gap-1 text-xs text-cyan hover:underline">
                View All <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loadingData ? (
              <div className="mt-4 space-y-2.5">
                <div className="skeleton h-14" />
                <div className="skeleton h-14" />
              </div>
            ) : history.length === 0 ? (
              historyError ? (
                <p role="alert" className="mt-4 text-sm text-danger-soft">
                  {historyError}
                </p>
              ) : (
                <EmptyState
                  compact
                  icon={Swords}
                  title="Your first match is waiting"
                  description="Complete a match to start building your arena record."
                  action={
                    <Link to="/rooms/create" className="btn-secondary inline-flex text-xs">
                      Create a Room
                    </Link>
                  }
                  className="mt-2 rounded-lg border border-surface-300/60 bg-surface/60"
                />
              )
            ) : (
              <ul className="mt-4 space-y-2.5">
                {history.slice(0, 4).map((m) => (
                  <li key={m.matchId}>
                    <Link
                      to={`/match/${m.matchId}/results`}
                      className="flex items-center justify-between rounded-lg border border-surface-300/60 bg-surface/80 px-4 py-3 transition hover:border-cyan/40"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg font-display text-xs font-bold ${
                            m.rank === 1
                              ? 'bg-accent/20 text-accent border border-accent/40'
                              : 'bg-surface-200 text-ink-muted'
                          }`}
                        >
                          #{m.rank ?? '—'}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {m.mode === 'duel' ? '1v1 Duel' : 'Free-For-All'} · {m.problemsSolved} solved
                          </p>
                          <p className="text-xs text-ink-dim">
                            {m.finishedAt ? new Date(m.finishedAt).toLocaleString() : 'Completed'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <p className="text-sm font-bold text-cyan">{m.score} pts</p>
                        <p className={m.ratingDelta >= 0 ? 'text-emerald-soft' : 'text-danger-soft'}>
                          {m.ratingDelta >= 0 ? '+' : ''}
                          {m.ratingDelta} Elo · +{m.xpEarned} XP
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Achievements */}
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-cyan" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Achievements (
                  {loadingData ? '…' : historyError ? '—' : `${unlockedCount}/${achievements.length}`})
                </h2>
              </div>
              <Link to="/profile" className="text-xs text-cyan hover:underline">
                Full Collection
              </Link>
            </div>

            {loadingData ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="skeleton h-24" />
                <div className="skeleton h-24" />
                <div className="skeleton h-24" />
              </div>
            ) : historyError ? (
              <p role="alert" className="mt-4 text-sm text-danger-soft">
                {historyError}
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {achievements.slice(0, 6).map((ach) => (
                <div
                  key={ach.id}
                  className={`rounded-lg border p-3 transition ${
                    ach.unlocked
                      ? 'border-accent/45 bg-accent/10'
                      : 'border-surface-300/60 bg-surface/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-hud text-xs font-bold uppercase text-white">
                      {ach.title}
                    </span>
                    {ach.unlocked ? (
                      <Shield className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-ink-dim" />
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">{ach.description}</p>
                  <p className="mt-2 font-mono text-[10px] text-cyan">{ach.progress}</p>
                </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Leaderboard Preview & Session Comms */}
        <div className="space-y-6 lg:col-span-4">
          <div className="hud-panel p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-accent" />
                <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                  Leaderboard Top 5
                </h2>
              </div>
              <Link to="/leaderboard" className="text-xs text-cyan hover:underline">
                See All
              </Link>
            </div>

            {loadingData ? (
              <div className="mt-4 space-y-2">
                <div className="skeleton h-9" />
                <div className="skeleton h-9" />
              </div>
            ) : leadersError ? (
              <p role="alert" className="mt-4 text-xs text-danger-soft">{leadersError}</p>
            ) : leaders.length === 0 ? (
              <EmptyState
                compact
                icon={Trophy}
                title="No rankings yet"
                description="Complete a match to claim your place on the leaderboard."
                className="mt-2 rounded-lg border border-surface-300/60 bg-surface/60"
              />
            ) : (
              <ul className="mt-4 space-y-2">
                {leaders.map((p) => (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      p.id === user.id
                        ? 'border-cyan/50 bg-cyan/10'
                        : 'border-surface-300/50 bg-surface/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-display font-bold text-ink-muted w-5">#{p.rank}</span>
                      <span className="font-semibold text-white">{p.displayName}</span>
                    </div>
                    <span className="font-mono font-bold text-cyan">{p.rating}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="hud-panel p-5">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan" />
              <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
                Session Notifications
              </h2>
            </div>
            {notifications.length === 0 ? (
              <EmptyState
                compact
                icon={Bell}
                title="You're all caught up"
                description="New lobby and match alerts will appear here."
                className="mt-2 rounded-lg border border-surface-300/60 bg-surface/60"
              />
            ) : (
              <ul className="mt-3 space-y-2">
                {notifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="rounded-lg border border-surface-300/50 bg-surface/70 p-2.5 text-xs">
                    <p className="font-semibold text-white">{n.title}</p>
                    {n.message && <p className="mt-0.5 text-ink-muted">{n.message}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ContributionHeatmap
            history={history}
            bestStreak={user.bestStreak ?? 0}
            loading={loadingData}
            error={historyError}
          />
        </div>
      </div>
    </section>
  );
}

function HudStat({ icon: Icon, label, value, color }) {
  const textCls =
    color === 'amber'
      ? 'text-accent'
      : color === 'emerald'
      ? 'text-emerald-soft'
      : 'text-cyan';

  return (
    <div className="rounded-xl border border-surface-300/80 bg-surface/80 px-4 py-3">
      <div className="flex items-center gap-1.5 text-ink-dim">
        <Icon className={`h-3.5 w-3.5 ${textCls}`} />
        <span className="font-hud text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <p className={`mt-1 font-display text-xl font-bold ${textCls}`}>{value}</p>
    </div>
  );
}
