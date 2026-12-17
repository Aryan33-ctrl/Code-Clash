import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Swords, Users, Sparkles, ArrowRight } from 'lucide-react';
import { useRoomStore } from '../stores/roomStore';
import { useAudioStore } from '../stores/audioStore';

const TOPICS = [
  'arrays',
  'strings',
  'hashmap',
  'stack',
  'binary-search',
  'dynamic-programming',
  'graphs',
  'two-pointers',
  'sorting',
];

export default function CreateRoomPage() {
  const navigate = useNavigate();
  const { createRoom, loading, error } = useRoomStore();
  const { play } = useAudioStore();

  const [topicInput, setTopicInput] = useState('');
  const [form, setForm] = useState({
    name: '',
    mode: 'duel',
    maxPlayers: 4,
    difficulty: 'mixed',
    problemCount: 1,
    durationMinutes: 30,
    topics: ['arrays'],
  });
  const [localError, setLocalError] = useState('');

  function toggleTopic(t) {
    play('click');
    setForm((prev) => {
      const has = prev.topics.includes(t);
      const topics =
        prev.topics.length === 1 && prev.topics[0] === 'arrays' && t !== 'arrays'
          ? []
          : prev.topics;
      return {
        ...prev,
        topics: has ? prev.topics.filter((x) => x !== t) : [...topics, t],
      };
    });
  }

  function addTopic() {
    const topic = topicInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!topic) return;

    play('click');
    setForm((prev) => {
      if (prev.topics.includes(topic)) return prev;
      const topics =
        prev.topics.length === 1 && prev.topics[0] === 'arrays' ? [] : prev.topics;
      return { ...prev, topics: [...topics, topic] };
    });
    setTopicInput('');
  }

  function handleTopicKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      addTopic();
    }
  }

  function applyPreset(preset) {
    play('click');
    if (preset === 'blitz') {
      setForm((prev) => ({ ...prev, mode: 'duel', problemCount: 1, durationMinutes: 15, difficulty: 'easy' }));
    } else if (preset === 'ranked') {
      setForm((prev) => ({ ...prev, mode: 'duel', problemCount: 2, durationMinutes: 30, difficulty: 'mixed' }));
    } else {
      setForm((prev) => ({ ...prev, mode: 'ffa', maxPlayers: 6, problemCount: 3, durationMinutes: 45, difficulty: 'mixed' }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    play('click');
    setLocalError('');
    try {
      const room = await createRoom({
        ...form,
        name: form.name.trim() || undefined,
        maxPlayers: form.mode === 'duel' ? 2 : form.maxPlayers,
      });
      play('matchFound');
      navigate(`/rooms/${room.id}`);
    } catch (err) {
      setLocalError(err.message || 'Failed to create room');
      play('submitFail');
    }
  }

  const displayError = localError || error;

  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <div className="hud-panel-cyan hud-corners p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-hud text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Match Deployment
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold uppercase text-white">
              Configure Arena Lobby
            </h1>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => applyPreset('blitz')} className="btn-secondary py-1 px-2.5 text-xs">
              Blitz 15m
            </button>
            <button type="button" onClick={() => applyPreset('ranked')} className="btn-secondary py-1 px-2.5 text-xs">
              Standard Duel
            </button>
            <button type="button" onClick={() => applyPreset('ffa')} className="btn-secondary py-1 px-2.5 text-xs">
              6P Arena
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {displayError && (
            <div className="rounded-lg border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs text-danger-soft">
              {displayError}
            </div>
          )}

          <div>
            <label htmlFor="room-name" className="label-hud">
              Arena Title (Optional)
            </label>
            <input
              id="room-name"
              className="input"
              placeholder="e.g. Cyber Grid Finals"
              maxLength={80}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <span className="label-hud">Game Mode</span>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'duel', label: '1v1 Cyber Duel', sub: '2 Players · Direct Elo', icon: Swords },
                { id: 'ffa', label: 'Free-For-All', sub: '3–10 Players · Scoreboard', icon: Users },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    play('click');
                    setForm({ ...form, mode: m.id });
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    form.mode === m.id
                      ? 'border-cyan bg-cyan/10 shadow-cyan-glow'
                      : 'border-surface-300 bg-surface/70 hover:border-surface-400'
                  }`}
                >
                  <m.icon className={`mt-0.5 h-5 w-5 ${form.mode === m.id ? 'text-cyan' : 'text-ink-dim'}`} />
                  <div>
                    <p className="font-hud text-sm font-bold uppercase text-white">{m.label}</p>
                    <p className="text-[11px] text-ink-muted">{m.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {form.mode === 'ffa' && (
            <div>
              <label htmlFor="max-players" className="label-hud">
                Max Combatants ({form.maxPlayers})
              </label>
              <input
                id="max-players"
                type="range"
                min={3}
                max={10}
                className="w-full accent-cyan cursor-pointer"
                value={form.maxPlayers}
                onChange={(e) => setForm({ ...form, maxPlayers: Number(e.target.value) })}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="difficulty" className="label-hud">
                Difficulty
              </label>
              <select
                id="difficulty"
                className="input"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="mixed">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label htmlFor="problems" className="label-hud">
                Problems (1–5)
              </label>
              <input
                id="problems"
                type="number"
                min={1}
                max={5}
                className="input"
                value={form.problemCount}
                onChange={(e) => setForm({ ...form, problemCount: Math.min(5, Math.max(1, Number(e.target.value) || 1)) })}
              />
            </div>
            <div>
              <label htmlFor="duration" className="label-hud">
                Duration (min)
              </label>
              <input
                id="duration"
                type="number"
                min={5}
                max={180}
                className="input"
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: Math.min(180, Math.max(5, Number(e.target.value) || 15)) })
                }
              />
            </div>
          </div>

          <div>
            <span className="label-hud">Algorithmic Topics</span>
            <div className="mb-3 flex gap-2">
              <input
                id="custom-topic"
                className="input min-w-0 flex-1"
                placeholder="Enter a topic, e.g. graph algorithms"
                maxLength={40}
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={handleTopicKeyDown}
                aria-label="Enter a custom algorithmic topic"
              />
              <button type="button" className="btn-secondary px-4" onClick={addTopic}>
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...TOPICS, ...form.topics])].map((t) => {
                const active = form.topics.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTopic(t)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                      active
                        ? 'border-cyan bg-cyan/15 text-cyan font-semibold'
                        : 'border-surface-300 bg-surface/70 text-ink-muted hover:border-surface-400 hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-3.5 font-display uppercase tracking-wider" disabled={loading}>
            <Sparkles className="h-4 w-4" />
            {loading ? 'Initializing Lobby…' : 'Deploy Lobby'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
