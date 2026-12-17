import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Swords, Trophy } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';

export default function HistoryPage() {
  const user = useAuthStore((s) => s.user);
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'wins' | 'duel' | 'ffa'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.isTestProfile) {
      setLoading(false);
      return;
    }
    api
      .get('/matches/history')
      .then(({ data }) => setHistory(data.data.history || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user?.isTestProfile]);

  const filtered = history.filter((h) => {
    if (filter === 'wins') return h.rank === 1;
    if (filter === 'duel') return h.mode === 'duel';
    if (filter === 'ffa') return h.mode === 'ffa';
    return true;
  });

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-hud text-xs font-bold uppercase tracking-[0.2em] text-cyan">
            Combat Log
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase text-white">
            Match History
          </h1>
        </div>

        <div className="flex rounded-lg border border-surface-300 bg-surface-50 p-1 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'wins', label: 'Wins' },
            { id: 'duel', label: '1v1' },
            { id: 'ffa', label: 'FFA' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1 font-hud font-bold uppercase tracking-wider transition ${
                filter === tab.id ? 'bg-cyan text-surface' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="mt-6 space-y-3">
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-danger/50 bg-danger/10 p-4 text-sm text-danger-soft">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="hud-panel mt-8 p-10 text-center">
          <Swords className="mx-auto h-10 w-10 text-ink-dim" />
          <p className="mt-3 text-sm text-ink-muted">
            {history.length === 0
              ? 'No completed matches logged yet.'
              : 'No matches match this filter.'}
          </p>
          <Link to="/rooms/create" className="btn-primary mt-5 inline-flex">
            Deploy a Room
          </Link>
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {filtered.map((h) => (
          <li key={h.matchId}>
            <Link
              to={`/match/${h.matchId}/results`}
              className="hud-panel flex items-center justify-between p-4 transition hover:border-cyan/50"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border font-display text-sm font-bold ${
                    h.rank === 1
                      ? 'border-accent/50 bg-accent/15 text-accent'
                      : 'border-surface-300 bg-surface-100 text-ink-muted'
                  }`}
                >
                  {h.rank === 1 ? <Trophy className="h-5 w-5" /> : `#${h.rank ?? '—'}`}
                </div>
                <div>
                  <p className="font-semibold text-white">
                    {h.mode === 'duel' ? '1v1 Cyber Duel' : 'Free-For-All'} · Rank #{h.rank ?? '—'}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-ink-dim">
                    <History className="h-3 w-3" />
                    {h.finishedAt ? new Date(h.finishedAt).toLocaleString() : 'Completed'} ·{' '}
                    {h.participantCount} players · {h.problemsSolved} solved
                  </p>
                </div>
              </div>

              <div className="text-right font-mono text-xs">
                <p className="text-base font-bold text-cyan">{h.score} pts</p>
                <p className="mt-0.5 text-ink-muted">
                  <span className="text-accent">+{h.xpEarned} XP</span> ·{' '}
                  <span className={h.ratingDelta >= 0 ? 'text-emerald-soft' : 'text-danger-soft'}>
                    {h.ratingDelta >= 0 ? '+' : ''}
                    {h.ratingDelta} Elo
                  </span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
