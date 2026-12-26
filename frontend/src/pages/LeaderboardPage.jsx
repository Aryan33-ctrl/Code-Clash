import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Trophy,
  UserMinus,
  UserPlus,
  UserCheck,
  UserX,
  Users,
  ShieldAlert,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import LeagueBadge from '../components/LeagueBadge';
import PlayerAvatar from '../components/PlayerAvatar';
import FriendRequestButton from '../components/FriendRequestButton';
import EmptyState from '../components/EmptyState';

export default function LeaderboardPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState('global'); // 'global' | 'friends'
  const [sort, setSort] = useState('rating'); // 'rating' | 'xp'
  const [players, setPlayers] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [friendPlayers, setFriendPlayers] = useState([]);
  const [friendStatuses, setFriendStatuses] = useState({});
  const [friendStatusLoading, setFriendStatusLoading] = useState(
    Boolean(user && !user.isTestProfile)
  );
  const [friendLoading, setFriendLoading] = useState(false);
  const [friendUsername, setFriendUsername] = useState('');
  const [friendError, setFriendError] = useState('');
  const [friendNotice, setFriendNotice] = useState('');
  const [friendBusyId, setFriendBusyId] = useState('');

  const loadFriends = useCallback(async () => {
    if (!user || user.isTestProfile) {
      setFriendLoading(false);
      setFriendStatusLoading(false);
      setFriendStatuses({});
      return;
    }

    setFriendLoading(true);
    setFriendStatusLoading(true);
    setFriendError('');
    try {
      const [socialResponse, leaderboardResponse] = await Promise.all([
        api.get('/friends'),
        api.get(`/friends/leaderboard?sort=${sort}`),
      ]);
      const social = socialResponse.data?.data || {};
      const leaderboard = leaderboardResponse.data?.data || {};
      setFriends(social.friends || []);
      setIncomingRequests(social.incomingRequests || []);
      setOutgoingRequests(social.outgoingRequests || []);
      setFriendPlayers(leaderboard.players || []);
      const statuses = {};
      for (const friend of social.friends || []) {
        statuses[friend.id] = { type: 'friend' };
      }
      for (const request of social.incomingRequests || []) {
        statuses[request.user.id] = { type: 'received', requestId: request.id };
      }
      for (const request of social.outgoingRequests || []) {
        statuses[request.user.id] = { type: 'sent' };
      }
      setFriendStatuses(statuses);
    } catch (error) {
      setFriendError(error.message || 'Could not load your friends');
    } finally {
      setFriendLoading(false);
      setFriendStatusLoading(false);
    }
  }, [sort, user]);

  useEffect(() => {
    if (tab === 'friends' || (user && !user.isTestProfile)) loadFriends();
  }, [tab, loadFriends, user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/stats/leaderboard?sort=${sort}&limit=50`)
      .then(({ data }) => {
        if (!active) return;
        const payload = data?.data || {};
        setAvailable(payload.available !== false);
        setPlayers(payload.players || []);
        setMyRank(payload.myRank ?? null);
      })
      .catch(() => {
        if (active) setAvailable(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sort]);

  async function sendFriendRequest(event) {
    event.preventDefault();
    setFriendBusyId('send');
    setFriendError('');
    setFriendNotice('');
    try {
      await api.post('/friends/requests', { username: friendUsername });
      setFriendUsername('');
      setFriendNotice('Friend request sent.');
      await loadFriends();
    } catch (error) {
      setFriendError(error.message || 'Could not send friend request');
    } finally {
      setFriendBusyId('');
    }
  }

  async function handleFriendAction(id, action, successMessage) {
    setFriendBusyId(id);
    setFriendError('');
    setFriendNotice('');
    try {
      await action();
      setFriendNotice(successMessage);
      await loadFriends();
    } catch (error) {
      setFriendError(error.message || 'Could not update your friends');
    } finally {
      setFriendBusyId('');
    }
  }

  function renderLeaderboard(rows) {
    return (
      <div className="hud-panel mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-surface-300/70 bg-surface/60 font-hud text-xs uppercase tracking-wider text-ink-dim">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">League</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">XP</th>
                <th className="px-4 py-3">Streak</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const isMe = p.id === user?.id;
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-surface-300/40 ${
                      isMe ? 'bg-cyan/10' : 'hover:bg-surface-100/40'
                    }`}
                  >
                    <td className="px-4 py-3 font-display font-bold">
                      {p.rank <= 3 ? (
                        <span className="inline-flex items-center gap-1 text-accent">
                          <Trophy className="h-3.5 w-3.5" /> #{p.rank}
                        </span>
                      ) : (
                        <span className="text-ink-muted">#{p.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          name={p.displayName || p.username}
                          avatarUrl={p.avatarUrl}
                          size="sm"
                          highlight={isMe}
                          enlargeable
                        />
                        <div>
                          <p className="font-semibold text-white">
                            {p.displayName}
                          </p>
                          <p className="text-xs text-ink-dim">@{p.username}</p>
                        </div>
                        {!user?.isTestProfile && (
                          <FriendRequestButton
                            targetUserId={p.id}
                            currentUserId={user?.id}
                            status={friendStatuses[p.id]}
                            disabled={friendStatusLoading}
                            compact
                            onStatusChange={(id, status) =>
                              setFriendStatuses((current) => ({ ...current, [id]: status }))
                            }
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <LeagueBadge rating={p.rating} />
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-cyan">
                      {p.rating}
                    </td>
                    <td className="px-4 py-3 font-mono text-white">
                      Lv.{p.level}
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-muted">
                      {p.xp}
                    </td>
                    <td className="px-4 py-3 font-mono text-accent">
                      {p.currentStreak ?? 0}d
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-hud text-xs font-bold uppercase tracking-[0.2em] text-cyan">
            Competitive Standings
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
            Arena Leaderboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-surface-300 bg-surface-50 p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab('global')}
              className={`rounded-md px-3 py-1.5 font-hud font-bold uppercase tracking-wider ${
                tab === 'global'
                  ? 'bg-cyan text-surface'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Global
            </button>
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`rounded-md px-3 py-1.5 font-hud font-bold uppercase tracking-wider ${
                tab === 'friends'
                  ? 'bg-cyan text-surface'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Friends
            </button>
          </div>

          <div className="flex rounded-lg border border-surface-300 bg-surface-50 p-1 text-xs">
            <button
              type="button"
              onClick={() => setSort('rating')}
              className={`rounded-md px-3 py-1.5 font-hud font-bold uppercase tracking-wider ${
                sort === 'rating'
                  ? 'bg-accent text-surface'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              By Rating
            </button>
            <button
              type="button"
              onClick={() => setSort('xp')}
              className={`rounded-md px-3 py-1.5 font-hud font-bold uppercase tracking-wider ${
                sort === 'xp'
                  ? 'bg-accent text-surface'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              By XP
            </button>
          </div>
        </div>
      </div>

      {myRank && tab === 'global' && (
        <div className="hud-panel-cyan mt-6 flex items-center justify-between px-5 py-3 text-sm">
          <span className="font-hud font-bold uppercase tracking-wider text-cyan">
            Your Global Standing
          </span>
          <span className="font-display text-lg font-bold text-white">
            Rank #{myRank}
          </span>
        </div>
      )}

      {tab === 'global' && friendError && !friendStatusLoading && (
        <p role="alert" className="mt-4 text-xs text-danger-soft">
          Could not load friend request status: {friendError}
        </p>
      )}

      {tab === 'friends' && (
        <div className="mt-6 space-y-4">
          {!user || user.isTestProfile ? (
            <div className="hud-panel p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-ink-dim" />
              <p className="mt-3 text-sm text-ink-muted">
                Sign in to add friends and view your friends leaderboard.
              </p>
            </div>
          ) : (
            <>
              <div className="hud-panel p-5">
                <h2 className="font-display text-lg font-bold uppercase text-white">
                  Add a friend
                </h2>
                <form
                  onSubmit={sendFriendRequest}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <label htmlFor="friend-username" className="sr-only">
                    Friend username
                  </label>
                  <input
                    id="friend-username"
                    value={friendUsername}
                    onChange={(event) => setFriendUsername(event.target.value)}
                    placeholder="Enter their username"
                    minLength={3}
                    maxLength={24}
                    pattern="[A-Za-z0-9_]{3,24}"
                    required
                    className="min-w-0 flex-1 rounded-lg border border-surface-300 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-cyan"
                  />
                  <button
                    type="submit"
                    disabled={friendBusyId === 'send'}
                    className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-xs disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    {friendBusyId === 'send' ? 'Sending...' : 'Send request'}
                  </button>
                </form>
                {friendError && (
                  <p role="alert" className="mt-3 text-sm text-danger-soft">
                    {friendError}
                  </p>
                )}
                {friendNotice && (
                  <p role="status" className="mt-3 text-sm text-emerald-soft">
                    {friendNotice}
                  </p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="hud-panel p-5">
                  <h3 className="flex items-center gap-2 font-hud text-xs font-bold uppercase tracking-wider text-cyan">
                    <UserCheck className="h-4 w-4" /> Incoming requests (
                    {incomingRequests.length})
                  </h3>
                  {friendLoading ? (
                    <div className="skeleton mt-3 h-8" />
                  ) : friendError ? null : incomingRequests.length === 0 ? (
                    <EmptyState
                      compact
                      icon={UserCheck}
                      title="No incoming requests"
                      description="New friend requests will appear here."
                    />
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {incomingRequests.map((request) => (
                        <li
                          key={request.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="truncate text-white">
                            {request.user.displayName}{' '}
                            <span className="text-ink-dim">
                              @{request.user.username}
                            </span>
                          </span>
                          <span className="flex shrink-0 gap-1">
                            <button
                              type="button"
                              aria-label={`Accept ${request.user.username}'s request`}
                              disabled={friendBusyId === request.id}
                              onClick={() =>
                                handleFriendAction(
                                  request.id,
                                  () =>
                                    api.post(
                                      `/friends/requests/${request.id}/accept`,
                                    ),
                                  'Friend request accepted.',
                                )
                              }
                              className="rounded-md p-1.5 text-emerald-soft hover:bg-surface-100 disabled:opacity-50"
                            >
                              <UserCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Decline ${request.user.username}'s request`}
                              disabled={friendBusyId === request.id}
                              onClick={() =>
                                handleFriendAction(
                                  request.id,
                                  () =>
                                    api.delete(
                                      `/friends/requests/${request.id}`,
                                    ),
                                  'Friend request declined.',
                                )
                              }
                              className="rounded-md p-1.5 text-danger-soft hover:bg-surface-100 disabled:opacity-50"
                            >
                              <UserX className="h-4 w-4" />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="hud-panel p-5">
                  <h3 className="flex items-center gap-2 font-hud text-xs font-bold uppercase tracking-wider text-ink-muted">
                    <Clock className="h-4 w-4" /> Sent requests (
                    {outgoingRequests.length})
                  </h3>
                  {friendLoading ? (
                    <div className="skeleton mt-3 h-8" />
                  ) : friendError ? null : outgoingRequests.length === 0 ? (
                    <EmptyState
                      compact
                      icon={Clock}
                      title="No pending requests"
                      description="Friend requests you send will be listed here."
                    />
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {outgoingRequests.map((request) => (
                        <li
                          key={request.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="truncate text-white">
                            {request.user.displayName}{' '}
                            <span className="text-ink-dim">
                              @{request.user.username}
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={friendBusyId === request.id}
                            onClick={() =>
                              handleFriendAction(
                                request.id,
                                () =>
                                  api.delete(`/friends/requests/${request.id}`),
                                'Friend request cancelled.',
                              )
                            }
                            className="rounded-md p-1.5 text-ink-muted hover:bg-surface-100 hover:text-white disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="hud-panel p-5">
                <h3 className="font-hud text-xs font-bold uppercase tracking-wider text-cyan">
                  Your friends ({friends.length})
                </h3>
                {friendLoading ? (
                  <div className="skeleton mt-3 h-8" />
                ) : friendError ? null : friends.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Users}
                    title="Your squad starts here"
                    description="Send a request above to add friends to your leaderboard."
                  />
                ) : (
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {friends.map((friend) => (
                      <li
                        key={friend.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="truncate text-white">
                          {friend.displayName}{' '}
                          <span className="text-ink-dim">
                            @{friend.username}
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${friend.username} from friends`}
                          disabled={friendBusyId === `friend-${friend.id}`}
                          onClick={() =>
                            handleFriendAction(
                              `friend-${friend.id}`,
                              () => api.delete(`/friends/${friend.id}`),
                              `${friend.displayName} removed from friends.`,
                            )
                          }
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface-100 hover:text-danger-soft disabled:opacity-50"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'global' && loading ? (
        <div className="mt-6 space-y-2.5">
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
        </div>
      ) : tab === 'global' && !available ? (
        <div className="hud-panel mt-6 p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 text-sm text-ink-muted">
            Live leaderboard data is unavailable because the backend database is
            currently offline.
          </p>
        </div>
      ) : tab === 'global' && players.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Trophy}
          title="No rankings yet"
          description="Complete a match to be among the first players on the global leaderboard."
          action={
            <Link
              to={user && !user.isTestProfile ? '/rooms/create' : '/register'}
              className="btn-primary inline-flex"
            >
              {user && !user.isTestProfile ? 'Create a Room' : 'Join CodeClash'}
            </Link>
          }
        />
      ) : tab === 'global' ? (
        renderLeaderboard(players)
      ) : friendLoading ? (
        <div className="mt-6 space-y-2.5">
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
          <div className="skeleton h-14" />
        </div>
      ) : friendError && !friends.length && !friendPlayers.length ? (
        <div
          role="alert"
          className="hud-panel mt-6 p-8 text-center text-sm text-danger-soft"
        >
          {friendError}
        </div>
      ) : friendPlayers.length ? (
        renderLeaderboard(friendPlayers)
      ) : (
        <EmptyState
          className="mt-6"
          icon={Users}
          title={friends.length ? 'No friend rankings yet' : 'Build your squad'}
          description={
            friends.length
              ? 'Your friends have not appeared in the rankings yet.'
              : 'Send a friend request above to compare your standings.'
          }
          action={
            friends.length ? null : (
              <button
                type="button"
                onClick={() => document.getElementById('friend-username')?.focus()}
                className="btn-secondary inline-flex items-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Add a Friend
              </button>
            )
          }
        />
      )}
    </section>
  );
}
