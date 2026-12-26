import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Trophy,
  Target,
  Award,
  Shield,
  Lock,
  History,
  LayoutDashboard,
  Swords,
  Camera,
  RotateCcw,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useToastStore } from '../stores/toastStore';
import {
  getXpProgress,
  getLeague,
  computeMatchStats,
  computeAchievements,
} from '../lib/progression';
import PlayerAvatar from '../components/PlayerAvatar';
import AvatarCropModal from '../components/AvatarCropModal';
import LeagueBadge from '../components/LeagueBadge';
import EmptyState from '../components/EmptyState';

export default function ProfilePage() {
  const { user, fetchMe, updateAvatar } = useAuthStore();
  const { push: pushToast } = useToastStore();
  const fileInputRef = useRef(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [pendingCropUrl, setPendingCropUrl] = useState(null);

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

  useEffect(() => {
    return () => {
      if (pendingCropUrl) URL.revokeObjectURL(pendingCropUrl);
    };
  }, [pendingCropUrl]);

  if (!user) return null;

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      pushToast({
        title: 'Invalid File',
        message: 'Please select a PNG, JPEG, WebP, or GIF image.',
        variant: 'error',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      pushToast({
        title: 'Image Too Large',
        message: 'Please choose an image smaller than 5 MB.',
        variant: 'error',
      });
      return;
    }

    if (pendingCropUrl) URL.revokeObjectURL(pendingCropUrl);
    setPendingCropUrl(URL.createObjectURL(file));
  }

  function handleCropCancel() {
    if (pendingCropUrl) URL.revokeObjectURL(pendingCropUrl);
    setPendingCropUrl(null);
  }

  async function handleCropSave(dataUrl) {
    setAvatarBusy(true);
    try {
      await updateAvatar(dataUrl);
      pushToast({
        title: 'Avatar Updated',
        message: 'Your profile picture has been saved.',
        variant: 'success',
      });
      if (pendingCropUrl) URL.revokeObjectURL(pendingCropUrl);
      setPendingCropUrl(null);
    } catch (err) {
      pushToast({
        title: 'Update Failed',
        message: err.message || 'Could not update profile picture.',
        variant: 'error',
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleAvatarReset() {
    setAvatarBusy(true);
    try {
      await updateAvatar(null);
      pushToast({
        title: 'Avatar Reset',
        message: 'Reverted to your default initial badge.',
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Reset Failed',
        message: err.message || 'Could not reset profile picture.',
        variant: 'error',
      });
    } finally {
      setAvatarBusy(false);
    }
  }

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
            <div className="flex flex-col items-center gap-2">
              <div className="relative group">
                <PlayerAvatar
                  name={user.displayName || user.username}
                  avatarUrl={user.avatarUrl}
                  size="xl"
                  highlight
                  enlargeable
                />
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile picture"
                  aria-label="Upload profile picture"
                  className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-lg border border-cyan/60 bg-surface-100 text-cyan shadow-cyan-glow transition hover:bg-cyan hover:text-surface disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              {user.avatarUrl && (
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={handleAvatarReset}
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-dim transition hover:text-danger-soft disabled:opacity-50"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> Reset DP
                </button>
              )}
            </div>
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
      <AvatarCropModal
        imageUrl={pendingCropUrl}
        onCancel={handleCropCancel}
        onSave={handleCropSave}
        busy={avatarBusy}
      />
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
