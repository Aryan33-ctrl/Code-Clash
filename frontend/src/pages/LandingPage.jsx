import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Swords,
  Zap,
  Cpu,
  Trophy,
  Terminal,
  Shield,
  ChevronRight,
  Users,
  Clock,
  Sparkles,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useAudioStore } from '../stores/audioStore';
import { LEAGUES } from '../lib/progression';
import LeagueBadge from '../components/LeagueBadge';
import PlayerAvatar from '../components/PlayerAvatar';
import EmptyState from '../components/EmptyState';

export default function LandingPage() {
  const user = useAuthStore((s) => s.user);
  const { play } = useAudioStore();

  const [overview, setOverview] = useState(null);
  const [leaders, setLeaders] = useState([]);
  const [leadersError, setLeadersError] = useState('');
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/stats/overview').catch((error) => ({ requestError: error })),
      api.get('/stats/leaderboard?limit=5').catch((error) => ({ requestError: error })),
    ])
      .then(([ovRes, lbRes]) => {
        if (!active) return;
        if (ovRes?.data?.data?.available) {
          setOverview(ovRes.data.data);
        }
        if (lbRes?.requestError) {
          setLeadersError(lbRes.requestError.message || 'Could not load leaderboard data.');
        } else if (lbRes?.data?.data?.available === false) {
          setLeadersError('Live leaderboard data is currently unavailable.');
        } else if (lbRes?.data?.data) {
          setLeaders(lbRes.data.data.players || []);
        } else {
          setLeadersError('Leaderboard data could not be read.');
        }
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative overflow-hidden">
      {/* Background grid & atmospheric lighting */}
      <div className="pointer-events-none absolute inset-0 bg-cyber-grid opacity-70" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-cyan/10 blur-[130px]" />

      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan/35 bg-cyan/10 px-3.5 py-1 text-xs font-hud font-bold uppercase tracking-[0.2em] text-cyan">
              <Activity className="h-3.5 w-3.5 animate-pulse" />
              Real-Time Competitive Coding Arena
            </div>

            <h1 className="mt-6 font-display text-4xl font-black uppercase leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Compete.{' '}
              <span className="bg-gradient-to-r from-cyan via-cyan-soft to-emerald-soft bg-clip-text text-transparent">
                Code.
              </span>{' '}
              <span className="text-accent">Conquer.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Enter a futuristic esports arena built for algorithmic combat. Spin up private 1v1
              duels or 10-player free-for-alls, generate custom AI contests, race against
              server-locked timers, and climb the competitive leagues.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                onClick={() => play('click')}
                className="btn-primary px-7 py-3.5 text-sm font-display uppercase tracking-wider"
              >
                <Swords className="h-4 w-4" />
                {user ? 'Enter Command Center' : 'Play Now'}
              </Link>
              <a
                href="#modes"
                onClick={() => play('click')}
                className="btn-secondary px-7 py-3.5 text-sm font-hud uppercase tracking-wider"
              >
                Explore Game
                <ChevronRight className="h-4 w-4 text-cyan" />
              </a>
              {!user && (
                <Link
                  to="/login"
                  onClick={() => play('click')}
                  className="btn-ghost px-4 py-3 text-sm font-hud uppercase tracking-wider text-ink-muted hover:text-cyan"
                >
                  Sign In
                </Link>
              )}
            </div>

            {/* Live Competitive Telemetry Strip (only shown when real DB stats exist) */}
            <div className="mt-10">
              {statsLoading ? (
                <div className="grid max-w-lg grid-cols-3 gap-3">
                  <div className="skeleton h-16" />
                  <div className="skeleton h-16" />
                  <div className="skeleton h-16" />
                </div>
              ) : overview ? (
                <div className="grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
                  <TelemetryStat label="Registered Fighters" value={overview.playersCount} accent="cyan" />
                  <TelemetryStat label="Matches Completed" value={overview.matchesCompleted} accent="amber" />
                  <TelemetryStat label="Active Lobbies" value={overview.activeRooms} accent="emerald" />
                  <TelemetryStat label="Arena Problems" value={overview.problemsCount} accent="cyan" />
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-surface-300 bg-surface-50/80 px-3.5 py-2 text-xs text-ink-dim">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Live arena telemetry will appear automatically once the backend database is connected.
                </div>
              )}
            </div>
          </div>

          {/* Right: Futuristic Arena HUD Preview */}
          <div className="lg:col-span-5">
            <div className="hud-panel-cyan hud-corners p-5 animate-float-y">
              <div className="flex items-center justify-between border-b border-surface-300/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald shadow-[0_0_8px_#10b981]" />
                  <span className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                    Arena HUD Preview
                  </span>
                </div>
                <span className="rounded bg-surface-200 px-2 py-0.5 font-mono text-[11px] text-accent">
                  1v1 DUEL · 14:28
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-cyan/30 bg-cyan/5 p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-cyan">You</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">200 PTS</p>
                  <p className="text-[11px] text-emerald-soft">2/2 Solved · 0s pen</p>
                </div>
                <div className="rounded-lg border border-accent/30 bg-accent/5 p-3">
                  <p className="font-hud text-[11px] uppercase tracking-wider text-accent">Opponent</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">100 PTS</p>
                  <p className="text-[11px] text-ink-muted">1/2 Solved · +20s pen</p>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-surface-300 bg-surface p-3.5 font-mono text-xs leading-relaxed text-ink-muted">
                <div className="flex items-center justify-between text-[11px] text-ink-dim">
                  <span>solution.py</span>
                  <span className="text-emerald-soft">ACCEPTED · 12ms</span>
                </div>
                <pre className="mt-2 overflow-x-auto text-cyan-soft">
{`def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return seen[target - x], i
        seen[x] = i`}
                </pre>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-ink-dim">
                <span className="flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-cyan" />
                  Monaco Dark Engine
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-accent" />
                  Socket.IO Live Sync
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GAME MODES */}
      <section id="modes" className="relative border-t border-surface-300/60 bg-surface-50/40 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl">
            <p className="font-hud text-xs font-bold uppercase tracking-[0.22em] text-cyan">
              Combat Formats
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
              Choose Your Battleground
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <ModeCard
              icon={Swords}
              badge="HEAD-TO-HEAD"
              title="1v1 Cyber Duel"
              description="Face off against a single rival in an intense algorithmic sprint. First to solve with lowest time penalty takes the Elo."
              accent="cyan"
            />
            <ModeCard
              icon={Users}
              badge="UP TO 10 PLAYERS"
              title="Free-For-All Arena"
              description="Host private tournament rooms for up to 10 coders. Track live standings on the match scoreboard as verdicts drop."
              accent="amber"
            />
            <ModeCard
              icon={Sparkles}
              badge="AI + CURATED"
              title="Adaptive Contest Forge"
              description="Generate fresh DSA problems tailored to your chosen topics and difficulty using Gemini AI, with instant curated bank fallback."
              accent="emerald"
            />
          </div>
        </div>
      </section>

      {/* HOW TO PLAY */}
      <section id="how-to-play" className="relative py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center">
            <p className="font-hud text-xs font-bold uppercase tracking-[0.22em] text-accent">
              Mission Protocol
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
              From Lobby to Victory in 4 Steps
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Deploy a Room',
                desc: 'Create a 1v1 or FFA lobby and share the 6-character invite code.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Forge the Contest',
                desc: 'Host generates AI or curated problems, reviews them, and locks the contest.',
                icon: Cpu,
              },
              {
                step: '03',
                title: 'Enter the Arena',
                desc: 'All players ready up. Server triggers the 5-second countdown into live coding.',
                icon: Clock,
              },
              {
                step: '04',
                title: 'Rank & Ascend',
                desc: 'Run sample checks, submit final solutions, earn XP, and climb competitive leagues.',
                icon: Trophy,
              },
            ].map((item) => (
              <div key={item.step} className="hud-panel p-5 transition hover:-translate-y-1 hover:border-cyan/40">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-black text-cyan/40">{item.step}</span>
                  <item.icon className="h-5 w-5 text-cyan" />
                </div>
                <h3 className="mt-4 font-hud text-lg font-bold uppercase tracking-wide text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LEADERBOARD & PROGRESSION PREVIEW */}
      <section className="relative border-t border-surface-300/60 bg-surface-50/40 py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-12">
          {/* Leaderboard Preview */}
          <div className="hud-panel p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                  Global Standings
                </p>
                <h3 className="mt-1 font-display text-xl font-bold uppercase text-white">
                  Top Competitors
                </h3>
              </div>
              <Link to="/leaderboard" className="btn-secondary py-1.5 text-xs">
                Full Standings
              </Link>
            </div>

            {statsLoading ? (
              <div className="mt-5 space-y-2.5">
                <div className="skeleton h-12" />
                <div className="skeleton h-12" />
                <div className="skeleton h-12" />
              </div>
            ) : leadersError ? (
              <div role="alert" className="mt-5 rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm text-danger-soft">
                {leadersError}
              </div>
            ) : leaders.length > 0 ? (
              <ul className="mt-5 space-y-2.5">
                {leaders.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-surface-300/60 bg-surface/80 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-display text-sm font-bold w-6 ${
                          p.rank === 1 ? 'text-accent' : p.rank <= 3 ? 'text-cyan' : 'text-ink-dim'
                        }`}
                      >
                        #{p.rank}
                      </span>
                      <PlayerAvatar
                        name={p.displayName || p.username}
                        avatarUrl={p.avatarUrl}
                        size="sm"
                        enlargeable
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">{p.displayName}</p>
                        <p className="text-xs text-ink-dim">@{p.username} · Lv.{p.level}</p>
                      </div>
                    </div>
                    <LeagueBadge rating={p.rating} showRating />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                className="mt-5 rounded-lg border border-surface-300/60 bg-surface/60"
                icon={Trophy}
                title="No rankings yet"
                description="Create an account and complete a match to earn your place."
                action={
                  !user && (
                    <Link to="/register" className="btn-primary inline-flex text-xs">
                      Join CodeClash
                    </Link>
                  )
                }
              />
            )}
          </div>

          {/* Progression & Leagues */}
          <div className="hud-panel p-6 lg:col-span-6">
            <p className="font-hud text-xs font-bold uppercase tracking-widest text-accent">
              Competitive Ladder
            </p>
            <h3 className="mt-1 font-display text-xl font-bold uppercase text-white">
              Leagues & Progression
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              Every match awards XP based on problem difficulty and victory bonuses. Ranked Elo
              determines your competitive tier.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {LEAGUES.map((tier) => (
                <div
                  key={tier.name}
                  className="rounded-lg border border-surface-300/70 bg-surface/80 p-3"
                >
                  <div className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" style={{ color: tier.color }} />
                    <span className="font-hud text-sm font-bold uppercase" style={{ color: tier.color }}>
                      {tier.name}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-dim">{tier.min}+ Rating</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-4 border-t border-surface-300/60 pt-4 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald" />
                Server-authoritative clocks
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald" />
                4 Languages (Python, JS, C++, Java)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald" />
                Hidden tests kept server-side
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-surface-300/70 bg-surface py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5 text-cyan" />
            <span className="font-display text-sm font-bold tracking-wider text-white">
              CODE<span className="text-cyan">CLASH</span>
            </span>
            <span className="text-xs text-ink-dim">· Compete. Code. Conquer.</span>
          </div>
          <div className="flex items-center gap-5 text-xs text-ink-muted">
            <Link to="/leaderboard" className="hover:text-cyan">Leaderboard</Link>
            <Link to="/login" className="hover:text-cyan">Login</Link>
            <Link to="/register" className="hover:text-cyan">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function TelemetryStat({ label, value, accent = 'cyan' }) {
  const color =
    accent === 'amber'
      ? 'text-accent'
      : accent === 'emerald'
      ? 'text-emerald-soft'
      : 'text-cyan';

  return (
    <div className="rounded-lg border border-surface-300/70 bg-surface-50/90 px-3 py-2.5">
      <p className="font-hud text-[10px] font-semibold uppercase tracking-widest text-ink-dim">
        {label}
      </p>
      <p className={`mt-0.5 font-display text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function ModeCard({ icon: Icon, badge, title, description, accent }) {
  const borderHover =
    accent === 'amber'
      ? 'hover:border-accent/50 hover:shadow-amber-glow'
      : accent === 'emerald'
      ? 'hover:border-emerald/50 hover:shadow-emerald-glow'
      : 'hover:border-cyan/50 hover:shadow-cyan-glow';
  const badgeColor =
    accent === 'amber'
      ? 'text-accent border-accent/35 bg-accent/10'
      : accent === 'emerald'
      ? 'text-emerald-soft border-emerald/35 bg-emerald/10'
      : 'text-cyan border-cyan/35 bg-cyan/10';

  return (
    <div className={`hud-panel p-6 transition duration-200 hover:-translate-y-1 ${borderHover}`}>
      <div className="flex items-center justify-between">
        <span className={`rounded border px-2 py-0.5 font-hud text-[11px] font-bold tracking-widest ${badgeColor}`}>
          {badge}
        </span>
        <Icon className="h-5 w-5 text-ink-muted" />
      </div>
      <h3 className="mt-4 font-display text-lg font-bold uppercase text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
    </div>
  );
}
