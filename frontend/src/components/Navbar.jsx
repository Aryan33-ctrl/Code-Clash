import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Trophy,
  History,
  PlusSquare,
  LogIn,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  User,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useToastStore } from '../stores/toastStore';
import { useAudioStore } from '../stores/audioStore';
import AudioControls from './AudioControls';
import LeagueBadge from './LeagueBadge';
import PlayerAvatar from './PlayerAvatar';
import EmptyState from './EmptyState';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const { notifications, markAllRead, clearNotifications } = useToastStore();
  const { play } = useAudioStore();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return undefined;
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notifOpen]);

  async function handleLogout() {
    play('click');
    await logout();
    setMobileOpen(false);
    navigate('/');
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-hud text-sm font-semibold uppercase tracking-wider transition ${
      isActive
        ? 'bg-cyan/15 text-cyan border border-cyan/35'
        : 'text-ink-muted hover:bg-surface-100 hover:text-ink border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-surface-300/70 bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        {/* Brand */}
        <Link
          to={user ? '/dashboard' : '/'}
          onClick={() => play('click')}
          className="group flex items-center gap-2.5"
        >
          <div className="flex h-11 w-12 items-center justify-center rounded-lg border border-cyan/50 bg-gradient-to-br from-cyan/20 to-surface-100 shadow-cyan-glow transition group-hover:border-cyan">
            <svg
              viewBox="0 0 64 64"
              aria-hidden="true"
              className="h-9 w-9"
            >
              <polygon
                points="32,4 58,18 58,46 32,60 6,46 6,18"
                fill="#070b14"
                stroke="#00f0ff"
                strokeWidth="3"
              />
              <path
                d="M24 22L14 32L24 42M40 22L50 32L40 42M35 18L29 46"
                stroke="#ff8c00"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-extrabold tracking-wider text-white">
              CODE<span className="text-cyan">CLASH</span>
            </span>
            <p className="hidden text-[10px] font-hud uppercase tracking-[0.22em] text-accent sm:block">
              Compete. Code. Conquer.
            </p>
          </div>
        </Link>

        {/* Primary Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass} onClick={() => play('click')}>
                <LayoutDashboard className="h-3.5 w-3.5" />
                Command
              </NavLink>
              <NavLink to="/rooms/create" className={navLinkClass} onClick={() => play('click')}>
                <PlusSquare className="h-3.5 w-3.5" />
                Create Room
              </NavLink>
              <NavLink to="/rooms/join" className={navLinkClass} onClick={() => play('click')}>
                <LogIn className="h-3.5 w-3.5" />
                Join Room
              </NavLink>
              <NavLink to="/leaderboard" className={navLinkClass} onClick={() => play('click')}>
                <Trophy className="h-3.5 w-3.5" />
                Leaderboard
              </NavLink>
              <NavLink to="/history" className={navLinkClass} onClick={() => play('click')}>
                <History className="h-3.5 w-3.5" />
                History
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/leaderboard" className={navLinkClass} onClick={() => play('click')}>
                <Trophy className="h-3.5 w-3.5" />
                Leaderboard
              </NavLink>
              <a
                href="/#modes"
                className="rounded-lg px-3 py-1.5 font-hud text-sm font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
              >
                Modes
              </a>
              <a
                href="/#how-to-play"
                className="rounded-lg px-3 py-1.5 font-hud text-sm font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
              >
                How to Play
              </a>
            </>
          )}
        </nav>

        {/* Right HUD Controls */}
        <div className="flex items-center gap-2">
          <AudioControls />

          {user ? (
            <>
              {/* Notifications */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    play('click');
                    setNotifOpen((v) => !v);
                    if (!notifOpen) markAllRead();
                  }}
                  aria-label="Notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-surface-300 bg-surface-100/80 text-ink-muted transition hover:border-cyan/40 hover:text-ink"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-surface">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="hud-panel-cyan absolute right-0 top-10 z-50 w-80 p-3 animate-slide-up">
                    <div className="flex items-center justify-between border-b border-surface-300/70 pb-2">
                      <span className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                        Comms Feed
                      </span>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="text-[11px] text-ink-dim hover:text-ink"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <EmptyState
                        compact
                        icon={Bell}
                        title="You're all caught up"
                        description="New alerts will appear here."
                      />
                    ) : (
                      <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="rounded-lg border border-surface-300/50 bg-surface/70 p-2.5 text-xs">
                            <p className="font-semibold text-ink">{n.title}</p>
                            {n.message && <p className="mt-0.5 text-ink-muted">{n.message}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Player chip */}
              <Link
                to="/profile"
                onClick={() => play('click')}
                className="hidden items-center gap-2 rounded-lg border border-surface-300 bg-surface-100/80 px-2.5 py-1 transition hover:border-cyan/40 sm:flex"
              >
                <PlayerAvatar
                  name={user.displayName || user.username}
                  avatarUrl={user.avatarUrl}
                  size="sm"
                  highlight
                />
                <div className="hidden text-left md:block leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-ink">
                      {user.displayName || user.username}
                    </span>
                    <span className="font-mono text-[10px] text-cyan">Lv.{user.level ?? 1}</span>
                  </div>
                  <LeagueBadge rating={user.rating ?? 1000} showRating />
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="hidden h-8 items-center gap-1.5 rounded-lg border border-surface-300 bg-surface-100/80 px-2.5 text-xs font-medium text-ink-muted transition hover:border-danger/40 hover:text-danger-soft sm:flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Exit</span>
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                onClick={() => play('click')}
                className="btn-secondary py-1.5 text-xs"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => play('click')}
                className="btn-primary py-1.5 text-xs"
              >
                Play Now
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-surface-300/70 bg-surface-50/95 px-4 py-4 backdrop-blur-xl lg:hidden animate-slide-up">
          <div className="flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg border border-surface-300 bg-surface-100 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <PlayerAvatar
                      name={user.displayName || user.username}
                      avatarUrl={user.avatarUrl}
                      size="sm"
                      highlight
                    />
                    <div>
                      <p className="text-sm font-semibold">{user.displayName || user.username}</p>
                      <p className="text-xs text-ink-dim">Lv.{user.level ?? 1} · {user.xp ?? 0} XP</p>
                    </div>
                  </div>
                  <LeagueBadge rating={user.rating ?? 1000} showRating />
                </Link>
                <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <LayoutDashboard className="h-4 w-4" /> Command Center
                </NavLink>
                <NavLink to="/rooms/create" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <PlusSquare className="h-4 w-4" /> Create Room
                </NavLink>
                <NavLink to="/rooms/join" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <LogIn className="h-4 w-4" /> Join Room
                </NavLink>
                <NavLink to="/leaderboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <Trophy className="h-4 w-4" /> Leaderboard
                </NavLink>
                <NavLink to="/history" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <History className="h-4 w-4" /> Match History
                </NavLink>
                <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <User className="h-4 w-4" /> Player Profile
                </NavLink>
                <button type="button" onClick={handleLogout} className="btn-danger mt-2 w-full">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/leaderboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <Trophy className="h-4 w-4" /> Leaderboard
                </NavLink>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                  Log in
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Play Now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
