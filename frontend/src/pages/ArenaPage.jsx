import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
  Trophy,
  History,
  Activity,
  Copy,
  Check,
  ArrowLeft,
  Code2,
  Cpu,
  FileText,
  Flag,
  Maximize2,
  Minimize2,
  AlertTriangle,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useMatchStore } from '../stores/matchStore';
import { useAudioStore } from '../stores/audioStore';
import { useToastStore } from '../stores/toastStore';
import api from '../lib/api';
import AudioControls from '../components/AudioControls';
import FriendRequestButton from '../components/FriendRequestButton';
import EmptyState from '../components/EmptyState';
import {
  getProblemStarterCode,
  difficultyBadgeClass,
  defineCodeClashMonacoTheme,
} from '../components/CodingWorkspace';

const LANG_OPTIONS = [
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'javascript', label: 'Node.js', monaco: 'javascript' },
  { id: 'cpp', label: 'C++17', monaco: 'cpp' },
  { id: 'java', label: 'Java', monaco: 'java' },
];

const DEFAULT_CODE = {
  python:
    '# Read from stdin, write to stdout\nimport sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    # Write your solution here\n\nif __name__ == "__main__":\n    solve()\n',
  javascript:
    '// Read from stdin, write to stdout\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim().split(/\\s+/);\n\nfunction solve() {\n  // Write your solution here\n}\n\nsolve();\n',
  cpp:
    '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \n    return 0;\n}\n',
  java:
    'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n\n    }\n}\n',
};

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getDraftKey(matchId, problemId, lang) {
  return `codeclash-draft:${matchId}:${problemId}:${lang}`;
}

function loadDraft(matchId, problemId, lang) {
  try {
    const saved = localStorage.getItem(getDraftKey(matchId, problemId, lang));
    return saved;
  } catch {
    return null;
  }
}

function saveDraft(matchId, problemId, lang, value) {
  try {
    localStorage.setItem(getDraftKey(matchId, problemId, lang), value);
  } catch {
    // ignore
  }
}

export default function ArenaPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const {
    match,
    contest,
    submissions,
    submissionsError,
    lastSubmission,
    sampleRunResult,
    matchEvents,
    fetchMatch,
    fetchProblems,
    fetchSubmissions,
    runSample,
    submit,
    completeMatch,
    runningSample,
    submitting,
    error,
  } = useMatchStore();
  const { play, setMusicMode } = useAudioStore();
  const participant = match?.participants?.find((p) => p.userId === user?.id);

  const [language, setLanguage] = useState('java');
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [code, setCode] = useState(DEFAULT_CODE.java);
  const [fontSize, setFontSize] = useState(14);
  const [remaining, setRemaining] = useState(0);
  const [submissionsReady, setSubmissionsReady] = useState(false);
  const [problemsReady, setProblemsReady] = useState(false);
  const [problemsError, setProblemsError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobilePane, setMobilePane] = useState('editor'); // 'problem' | 'editor' | 'standings'
  const [drawerTab, setDrawerTab] = useState('testcase'); // 'testcase' | 'verdict' | 'sample' | 'history'
  const [friendStatuses, setFriendStatuses] = useState({});
  const [friendStatusLoading, setFriendStatusLoading] = useState(
    Boolean(user?.id && !user.isTestProfile)
  );
  const [friendStatusError, setFriendStatusError] = useState('');
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [copiedSampleIdx, setCopiedSampleIdx] = useState(null);
  const [problemPaneWidth, setProblemPaneWidth] = useState(32);
  const [standingsPaneWidth, setStandingsPaneWidth] = useState(24);
  const [drawerHeight, setDrawerHeight] = useState(220);

  const clockOffsetRef = useRef(0);
  const lastTickRef = useRef(null);
  const workspaceRef = useRef(null);
  const resizeTargetRef = useRef(null);
  const editorPaneRef = useRef(null);
  const editorInstanceRef = useRef(null);
  const codeEditedRef = useRef(false);
  const editorContextRef = useRef(null);

  // Switch OST intensity to Arena mode
  useEffect(() => {
    setMusicMode('arena');
    return () => setMusicMode('lobby');
  }, [setMusicMode]);

  // Initial fetch of match, problems, and submission history
  useEffect(() => {
    let active = true;
    setProblemsReady(false);
    setProblemsError('');
    fetchMatch(matchId).catch(() => navigate('/dashboard'));
    fetchProblems(matchId)
      .catch((fetchError) => {
        if (active) setProblemsError(fetchError.message || 'Could not load match problems.');
      })
      .finally(() => {
        if (active) setProblemsReady(true);
      });
    return () => {
      active = false;
    };
  }, [matchId, fetchMatch, fetchProblems, navigate]);

  useEffect(() => {
    if (!user?.id || user.isTestProfile) {
      setFriendStatuses({});
      setFriendStatusLoading(false);
      return undefined;
    }

    let active = true;
    setFriendStatusLoading(true);
    setFriendStatusError('');
    api
      .get('/friends')
      .then(({ data }) => {
        if (!active) return;
        const social = data?.data || {};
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
      })
      .catch((error) => {
        if (active) setFriendStatusError(error.message || 'Could not load friend request status');
      })
      .finally(() => {
        if (active) setFriendStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, user?.isTestProfile]);

  useEffect(() => {
    let active = true;
    setSubmissionsReady(false);
    fetchSubmissions(matchId).finally(() => {
      if (active) setSubmissionsReady(true);
    });
    return () => {
      active = false;
    };
  }, [matchId, fetchSubmissions]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen = document.fullscreenElement === editorPaneRef.current;
      setIsFullscreen(fullscreen);
      requestAnimationFrame(() => editorInstanceRef.current?.layout());
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Sync server clock offset & live countdown timer
  useEffect(() => {
    if (!match) return undefined;
    if (match.serverTime) {
      clockOffsetRef.current = new Date(match.serverTime).getTime() - Date.now();
    }

    const computeRemaining = () => {
      if (participant?.completedAt) return 0;
      const serverNow = Date.now() + clockOffsetRef.current;
      if (match.status === 'countdown' && match.startsAt) {
        return Math.max(0, Math.ceil((new Date(match.startsAt).getTime() - serverNow) / 1000));
      }
      if (match.status === 'running' && match.endsAt) {
        return Math.max(0, Math.ceil((new Date(match.endsAt).getTime() - serverNow) / 1000));
      }
      return 0;
    };

    const initialRem = computeRemaining();
    setRemaining(initialRem);
    if (participant?.completedAt) return undefined;

    const timer = setInterval(() => {
      const sec = computeRemaining();
      setRemaining(sec);

      // Play crisp countdown tick during final 5s of countdown
      if (match.status === 'countdown' && sec > 0 && sec <= 5 && lastTickRef.current !== sec) {
        lastTickRef.current = sec;
        play('tick');
      }
    }, 500);

    return () => clearInterval(timer);
  }, [match, participant?.completedAt, play]);

  // Redirect to results when match finishes
  useEffect(() => {
    if (match?.status === 'finished') {
      navigate(`/match/${matchId}/results`);
    } else if (participant?.completedAt) {
      navigate('/dashboard');
    }
  }, [match?.status, participant?.completedAt, matchId, navigate]);

  const problems = contest?.problems || [];
  const activeEntry = problems[activeProblemIdx];
  const active = activeEntry?.problem;

  // Load saved draft whenever active problem or language changes
  useEffect(() => {
    const context = `${matchId}:${active?.id || ''}:${language}`;
    if (editorContextRef.current !== context) {
      editorContextRef.current = context;
      codeEditedRef.current = false;
      setCode(getProblemStarterCode(active, language));
      setSelectedSampleIdx(0);
      setUseCustomInput(false);
      setCustomInput(active?.sampleTests?.[0]?.input ?? '');
    }
    if (!active?.id || !submissionsReady || codeEditedRef.current) return;

    const savedDraft = loadDraft(matchId, active.id, language);
    const savedSubmission = submissions.find(
      (submission) =>
        submission.matchId === matchId &&
        submission.problemId === active.id &&
        submission.language === language &&
        submission.sourceCode
    );
    setCode(savedDraft ?? savedSubmission?.sourceCode ?? getProblemStarterCode(active, language));
  }, [matchId, active, language, submissionsReady, submissions]);

  const handleCodeChange = useCallback(
    (val) => {
      const next = val || '';
      codeEditedRef.current = true;
      setCode(next);
      if (active?.id) {
        saveDraft(matchId, active.id, language, next);
      }
    },
    [matchId, active?.id, language]
  );

  function handleResetTemplate() {
    setConfirmResetOpen(true);
  }

  function confirmResetTemplate() {
    play('click');
    const tpl = getProblemStarterCode(active, language);
    codeEditedRef.current = true;
    setCode(tpl);
    if (active?.id) {
      saveDraft(matchId, active.id, language, tpl);
    }
    setConfirmResetOpen(false);
  }

  async function handleToggleFullscreen() {
    try {
      if (document.fullscreenElement === editorPaneRef.current) {
        await document.exitFullscreen();
      } else if (editorPaneRef.current?.requestFullscreen) {
        await editorPaneRef.current.requestFullscreen();
      } else {
        throw new Error('Fullscreen mode is not supported by this browser.');
      }
    } catch (err) {
      useToastStore.getState().push({
        title: 'Fullscreen Unavailable',
        message: err.message || 'Could not open the editor in fullscreen mode.',
        variant: 'error',
      });
    }
  }

  async function handleFinishContest() {
    if (!match || !allProblemsAccepted || completing) return;
    if (!window.confirm('Finish your contest attempt and return to the dashboard?')) return;

    play('click');
    setCompleting(true);
    try {
      await completeMatch(match.id);
      navigate('/dashboard');
    } catch (err) {
      useToastStore.getState().push({
        title: 'Could Not Finish Contest',
        message: err.message || 'Your contest attempt could not be completed.',
        variant: 'error',
      });
    } finally {
      setCompleting(false);
    }
  }

  async function handleRunSample() {
    if (!active?.id || !match) return;
    play('click');
    setDrawerTab('sample');
    try {
      await runSample({
        matchId: match.id,
        problemId: active.id,
        language,
        sourceCode: code,
        customInput: useCustomInput ? customInput : null,
      });
    } catch {
      // error stored in matchStore
    }
  }

  async function handleSubmit() {
    if (!active?.id || !match) return;
    play('click');
    setDrawerTab('verdict');
    try {
      await submit({
        matchId: match.id,
        problemId: active.id,
        language,
        sourceCode: code,
      });
    } catch {
      // error stored in matchStore
    }
  }

  function handleResizeStart(event, target) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeTargetRef.current = target;
  }

  function handleWorkspacePointerMove(event) {
    const target = resizeTargetRef.current;
    if (!target) return;

    if (target === 'drawer') {
      const editorBounds = editorPaneRef.current?.getBoundingClientRect();
      if (!editorBounds) return;
      const height = editorBounds.bottom - event.clientY;
      setDrawerHeight(Math.max(140, Math.min(editorBounds.height * 0.65, height)));
      return;
    }

    const bounds = workspaceRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width <= 0) return;
    const gutterPercent = (16 / bounds.width) * 100;
    const editorMinPercent = (360 / bounds.width) * 100;

    if (target === 'problem') {
      const width = ((event.clientX - bounds.left) / bounds.width) * 100;
      const min = Math.max(18, (250 / bounds.width) * 100);
      const max = Math.min(
        48,
        100 - standingsPaneWidth - editorMinPercent - gutterPercent
      );
      setProblemPaneWidth(Math.max(min, Math.min(max, width)));
      return;
    }

    const width = ((bounds.right - event.clientX - 8) / bounds.width) * 100;
    const min = Math.max(18, (250 / bounds.width) * 100);
    const max = Math.min(
      38,
      100 - problemPaneWidth - editorMinPercent - gutterPercent
    );
    setStandingsPaneWidth(Math.max(min, Math.min(max, width)));
  }

  function handleWorkspacePointerEnd() {
    resizeTargetRef.current = null;
  }

  function handleResizeKeyDown(event, target) {
    const step = event.shiftKey ? 5 : 2;
    if (target === 'drawer') {
      const bounds = editorPaneRef.current?.getBoundingClientRect();
      const max = bounds ? Math.max(140, bounds.height * 0.65) : Number.POSITIVE_INFINITY;
      const delta =
        event.key === 'ArrowUp' ? step * 10 : event.key === 'ArrowDown' ? -step * 10 : 0;
      if (!delta) return;
      setDrawerHeight((height) => Math.max(140, Math.min(max, height + delta)));
      event.preventDefault();
      return;
    }

    const bounds = workspaceRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width <= 0) return;
    const gutterPercent = (16 / bounds.width) * 100;
    const editorMinPercent = (360 / bounds.width) * 100;

    if (target === 'problem') {
      const delta = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
      if (!delta) return;
      const min = Math.max(18, (250 / bounds.width) * 100);
      const max = Math.min(
        48,
        100 - standingsPaneWidth - editorMinPercent - gutterPercent
      );
      setProblemPaneWidth((width) => Math.max(min, Math.min(max, width + delta)));
      event.preventDefault();
      return;
    }

    const delta = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0;
    if (!delta) return;
    const min = Math.max(18, (250 / bounds.width) * 100);
    const max = Math.min(
      38,
      100 - problemPaneWidth - editorMinPercent - gutterPercent
    );
    setStandingsPaneWidth((width) => Math.max(min, Math.min(max, width + delta)));
    event.preventDefault();
  }

  if (!match) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface">
        <div className="hud-panel-cyan p-8 text-center">
          <Cpu className="mx-auto h-8 w-8 animate-spin text-cyan" />
          <p className="mt-3 font-hud text-sm uppercase tracking-widest text-cyan">
            Synchronizing Arena Telemetry…
          </p>
        </div>
      </div>
    );
  }

  if (!problemsReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface">
        <div className="hud-panel-cyan p-8 text-center">
          <Cpu className="mx-auto h-8 w-8 animate-spin text-cyan" />
          <p className="mt-3 font-hud text-sm uppercase tracking-widest text-cyan">
            Loading Match Problems…
          </p>
        </div>
      </div>
    );
  }

  if (problemsError) {
    return (
      <section className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 text-center">
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-5 text-sm text-danger-soft">
          {problemsError}
        </div>
        <Link to="/dashboard" className="btn-secondary mt-5">
          Return to Dashboard
        </Link>
      </section>
    );
  }

  if (!active) {
    return (
      <section className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-4">
        <EmptyState
          icon={Code2}
          title="No problems available"
          description="This match has no problem data to display. Return to the dashboard to choose another room."
          action={
            <Link to="/dashboard" className="btn-secondary inline-flex">
              Return to Dashboard
            </Link>
          }
        />
      </section>
    );
  }

  const leaderboard = match.participants || [];
  const me = participant;
  const opponent = leaderboard.find((p) => p.userId !== user?.id);
  const totalProblems = problems.length || match.problemIds?.length || 1;
  const allProblemsAccepted =
    problems.length > 0 &&
    problems.every((entry) =>
      me?.problemResults?.some(
        (result) => result.problemId === entry.problem?.id && result.status === 'accepted'
      )
    );
  const isUrgent = match.status === 'running' && remaining <= 60;

  return (
    <div className="relative flex min-h-screen flex-col bg-surface lg:h-screen lg:overflow-hidden">
      {/* COUNTDOWN OVERLAY */}
      {match.status === 'countdown' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/85 backdrop-blur-md">
          <div className="hud-panel-cyan hud-corners max-w-md p-10 text-center">
            <p className="font-hud text-xs font-bold uppercase tracking-[0.3em] text-cyan">
              Match Deployment Imminent
            </p>
            <div
              key={remaining}
              className="mt-4 font-display text-7xl font-black text-accent animate-countdown-pop"
            >
              {remaining > 0 ? remaining : 'GO!'}
            </div>
            <p className="mt-4 text-sm text-ink-muted">
              {match.mode === 'duel' ? '1v1 Cyber Duel' : 'Free-For-All'} · {totalProblems} Problem(s)
            </p>
          </div>
        </div>
      )}

      {/* TOP ARENA HUD BAR */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-300/80 bg-surface-50/95 px-3 py-2 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            title="Return to Command Center"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink-muted hover:border-cyan/40 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden font-display text-sm font-extrabold tracking-wider text-white sm:inline">
              CODE<span className="text-cyan">CLASH</span>
            </span>
            <span className="rounded border border-cyan/35 bg-cyan/10 px-2 py-0.5 font-hud text-[11px] font-bold uppercase text-cyan">
              {match.mode === 'duel' ? '1v1' : 'FFA'}
            </span>
          </div>

          {/* Problem Switcher Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {problems.map((cp, i) => {
              const pr = me?.problemResults?.find((r) => r.problemId === cp.problem?.id);
              const solved = pr?.status === 'accepted';
              const attempted = pr?.status === 'attempted';
              return (
                <button
                  key={cp.order}
                  type="button"
                  onClick={() => {
                    play('click');
                    setActiveProblemIdx(i);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                    i === activeProblemIdx
                      ? 'border-cyan bg-cyan/15 text-cyan shadow-cyan-glow'
                      : solved
                      ? 'border-emerald/40 bg-emerald/10 text-emerald-soft'
                      : 'border-surface-300 bg-surface-100 text-ink-muted hover:border-surface-400'
                  }`}
                >
                  <span>P{cp.order}</span>
                  {solved && <CheckCircle2 className="h-3 w-3 text-emerald" />}
                  {attempted && !solved && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Player vs Opponent + Match Clock */}
        <div className="flex items-center gap-4">
          {me && opponent && match.mode === 'duel' && (
            <div className="hidden items-center gap-2.5 rounded-lg border border-surface-300/80 bg-surface px-3 py-1 xl:flex">
              <div className="text-right text-xs">
                <span className="font-semibold text-cyan">{me.displayName}</span>
                <span className="ml-2 font-mono font-bold text-white">{me.score}</span>
              </div>
              <span className="font-display text-[10px] font-black text-accent">VS</span>
              <div className="text-left text-xs">
                <span className="font-mono font-bold text-white">{opponent.score}</span>
                <span className="ml-2 font-semibold text-ink-muted">{opponent.displayName}</span>
              </div>
            </div>
          )}

          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1 ${
              isUrgent
                ? 'border-danger/60 bg-danger/15 text-danger-soft animate-pulse'
                : 'border-accent/40 bg-accent/10 text-accent'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span className="font-mono text-lg font-bold tracking-wider">
              {formatTime(remaining)}
            </span>
          </div>
        </div>

        {/* Right: Audio & Status */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {match.status === 'running' && !me?.completedAt && (
            <button
              type="button"
              onClick={handleFinishContest}
              disabled={!allProblemsAccepted || completing || submitting || runningSample}
              title={
                allProblemsAccepted
                  ? 'Finish and leave the contest'
                  : 'Submit an accepted solution for every problem to finish'
              }
              className="btn-amber px-2.5 py-1.5 text-xs"
            >
              <Flag className="h-3.5 w-3.5" />
              {completing ? 'Finishing…' : 'Finish Contest'}
            </button>
          )}
          <span
            className={`hidden rounded px-2 py-1 font-hud text-[11px] font-bold uppercase tracking-widest sm:inline ${
              match.status === 'running'
                ? 'bg-emerald/15 text-emerald-soft'
                : 'bg-accent/15 text-accent'
            }`}
          >
            {match.status}
          </span>
          <AudioControls compact />
        </div>
      </header>

      {/* MOBILE / TABLET PANE SWITCHER */}
      <div className="flex border-b border-surface-300 bg-surface-50 lg:hidden">
        {[
          { id: 'problem', label: 'Problem', icon: FileText },
          { id: 'editor', label: 'Code & Run', icon: Code2 },
          { id: 'standings', label: 'Standings', icon: Trophy },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePane(tab.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 font-hud text-xs font-bold uppercase tracking-wider transition ${
              mobilePane === tab.id
                ? 'border-b-2 border-cyan bg-cyan/10 text-cyan'
                : 'text-ink-muted'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* MAIN 3-PANE ARENA WORKSPACE */}
      <div
        ref={workspaceRef}
        className="arena-resizable-workspace grid min-h-0 flex-1 grid-cols-1 lg:overflow-hidden"
        style={{
          '--problem-pane-width': `${problemPaneWidth}%`,
          '--standings-pane-width': `${standingsPaneWidth}%`,
        }}
        onPointerMove={handleWorkspacePointerMove}
        onPointerUp={handleWorkspacePointerEnd}
        onPointerCancel={handleWorkspacePointerEnd}
      >
        {/* PANE 1: PROBLEM STATEMENT */}
        <aside
          className={`min-h-0 overflow-y-auto border-r border-surface-300/70 bg-surface-50/60 p-4 sm:p-5 ${
            mobilePane === 'problem' ? 'block' : 'hidden lg:block'
          }`}
        >
          {active ? (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider ${difficultyBadgeClass(
                      active.difficulty
                    )}`}
                  >
                    {active.difficulty}
                  </span>
                  <span className="font-mono text-xs font-bold text-cyan">
                    {activeEntry?.points || 100} PTS · {active.timeLimitMs}ms · {active.memoryLimitMb}MB
                  </span>
                </div>

                <h1 className="mt-2.5 font-display text-xl font-bold text-white">
                  {activeEntry?.order}. {active.title}
                </h1>

                {(active.topics?.length > 0 || active.timeComplexity || active.spaceComplexity) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(active.topics || []).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-surface-100 px-2 py-0.5 font-mono text-[10px] text-ink-dim"
                      >
                        {t}
                      </span>
                    ))}
                    {active.timeComplexity && (
                      <span className="rounded border border-emerald/30 bg-emerald/10 px-2 py-0.5 font-mono text-[10px] text-emerald-soft">
                        Time: {active.timeComplexity}
                      </span>
                    )}
                    {active.spaceComplexity && (
                      <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] text-cyan">
                        Space: {active.spaceComplexity}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {active.statement}
              </div>

              {active.inputFormat && (
                <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                  <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                    Input Format
                  </h3>
                  <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                    {active.inputFormat}
                  </pre>
                </div>
              )}

              {active.outputFormat && (
                <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                  <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                    Output Format
                  </h3>
                  <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                    {active.outputFormat}
                  </pre>
                </div>
              )}

              {active.constraints && (
                <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                  <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-accent">
                    Constraints
                  </h3>
                  <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                    {active.constraints}
                  </pre>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-white">
                  Sample Cases
                </h3>
                {(active.sampleTests || []).length === 0 ? (
                  <EmptyState
                    compact
                    icon={Terminal}
                    title="No examples available"
                    description="This problem has no visible sample inputs."
                  />
                ) : (active.sampleTests || []).map((t, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-surface-300/70 bg-surface p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-hud font-bold uppercase text-cyan">Sample {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(t.input).catch(() => {});
                          setCopiedSampleIdx(i);
                          setTimeout(() => setCopiedSampleIdx(null), 1500);
                        }}
                        className="flex items-center gap-1 text-[11px] text-ink-dim hover:text-cyan"
                      >
                        {copiedSampleIdx === i ? (
                          <Check className="h-3 w-3 text-emerald" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        Copy Input
                      </button>
                    </div>
                    <p className="mt-2 font-hud text-[10px] uppercase tracking-wider text-ink-dim">
                      Input
                    </p>
                    <pre className="mt-1 overflow-x-auto rounded bg-surface-100 p-2 font-mono text-ink">
                      {t.input}
                    </pre>
                    <p className="mt-2 font-hud text-[10px] uppercase tracking-wider text-ink-dim">
                      Expected Output
                    </p>
                    <pre className="mt-1 overflow-x-auto rounded bg-surface-100 p-2 font-mono text-emerald-soft">
                      {t.expectedOutput}
                    </pre>
                    {t.explanation && (
                      <p className="mt-2 text-ink-muted">{t.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="skeleton h-8 w-2/3" />
              <div className="skeleton h-32 w-full" />
              <div className="skeleton h-24 w-full" />
            </div>
          )}
        </aside>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize problem panel"
          aria-valuenow={problemPaneWidth}
          title="Drag to resize; use arrow keys when focused"
          tabIndex={0}
          className="arena-resize-handle hidden lg:block"
          onPointerDown={(event) => handleResizeStart(event, 'problem')}
          onKeyDown={(event) => handleResizeKeyDown(event, 'problem')}
        />

        {/* PANE 2: MONACO CODE EDITOR + RUN/SUBMIT + TEST DRAWER */}
        <div
          ref={editorPaneRef}
          className={`arena-editor-fullscreen flex min-h-0 flex-col bg-surface lg:overflow-hidden ${
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Editor Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-300/80 bg-surface-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <select
                aria-label="Programming language"
                className="input w-auto py-1.5 text-xs font-semibold"
                value={language}
                onChange={(e) => {
                  play('click');
                  setLanguage(e.target.value);
                }}
              >
                {LANG_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Editor font size"
                className="input w-auto py-1.5 text-xs"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
              >
                <option value={13}>13px</option>
                <option value={14}>14px</option>
                <option value={16}>16px</option>
              </select>

              <button
                type="button"
                onClick={handleResetTemplate}
                title="Reset to template"
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Open editor fullscreen'}
                aria-label={isFullscreen ? 'Exit fullscreen editor' : 'Open fullscreen editor'}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                className="btn-secondary py-1.5 text-xs"
                disabled={
                  runningSample ||
                  submitting ||
                  match.status !== 'running' ||
                  Boolean(me?.completedAt) ||
                  !active
                }
                onClick={handleRunSample}
              >
                <Play className="h-3.5 w-3.5 text-cyan" />
                {runningSample ? 'Running…' : 'Run Samples'}
              </button>

              <button
                type="button"
                className="btn-primary py-1.5 text-xs"
                disabled={
                  submitting ||
                  runningSample ||
                  match.status !== 'running' ||
                  Boolean(me?.completedAt) ||
                  !active
                }
                onClick={handleSubmit}
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Judging…' : 'Submit'}
              </button>
            </div>
          </div>

          {/* Monaco Editor Container */}
          <div className="min-h-0 flex-1">
            <Editor
              height="100%"
              theme="codeclash-dark"
              beforeMount={defineCodeClashMonacoTheme}
              language={LANG_OPTIONS.find((l) => l.id === language)?.monaco || 'python'}
              value={code}
              onChange={handleCodeChange}
              onMount={(editor) => {
                editorInstanceRef.current = editor;
              }}
              options={{
                fontSize,
                fontFamily: "'JetBrains Mono', monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 12, bottom: 12 },
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                quickSuggestions: { other: true, comments: false, strings: true },
                suggestOnTriggerCharacters: true,
                wordBasedSuggestions: 'currentDocument',
                parameterHints: { enabled: true },
                autoClosingBrackets: 'always',
                tabCompletion: 'on',
              }}
            />
          </div>

          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize testcase panel"
            aria-valuenow={drawerHeight}
            title="Drag to resize; use arrow keys when focused"
            tabIndex={0}
            className="arena-resize-handle arena-resize-handle-horizontal"
            onPointerDown={(event) => handleResizeStart(event, 'drawer')}
            onKeyDown={(event) => handleResizeKeyDown(event, 'drawer')}
          />

          {/* Bottom Verdicts / Testcase / Sample Run / Submissions Drawer */}
          <div
            className="flex min-h-0 shrink-0 flex-col border-t border-surface-300/80 bg-surface-50/95"
            style={{ height: drawerHeight }}
          >
            <div className="flex items-center justify-between border-b border-surface-300/60 px-3 py-1.5">
              <div className="flex items-center gap-1">
                {[
                  { id: 'testcase', label: 'Testcase' },
                  { id: 'sample', label: 'Test Result' },
                  { id: 'verdict', label: 'Submit Verdict' },
                  { id: 'history', label: `Submissions (${submissions.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTab(t.id)}
                    className={`rounded px-2.5 py-1 font-hud text-xs font-bold uppercase tracking-wider transition ${
                      drawerTab === t.id
                        ? 'bg-cyan/15 text-cyan'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="hidden font-mono text-[10px] text-ink-dim sm:inline">
                Draft auto-saved locally
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
              {error && (
                <div className="mb-2 rounded border border-danger/50 bg-danger/10 px-3 py-2 text-danger-soft">
                  {error}
                </div>
              )}

              {drawerTab === 'testcase' && active && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(active.sampleTests || []).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setUseCustomInput(false);
                          setSelectedSampleIdx(idx);
                        }}
                        className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                          !useCustomInput && selectedSampleIdx === idx
                            ? 'border-cyan bg-cyan/15 text-cyan'
                            : 'border-surface-300 bg-surface text-ink-muted'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setUseCustomInput(true)}
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                        useCustomInput
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-surface-300 bg-surface text-ink-muted'
                      }`}
                    >
                      + Custom Input
                    </button>
                  </div>
                  {useCustomInput ? (
                    <textarea
                      rows={3}
                      className="input font-mono text-xs"
                      placeholder="Custom stdin input..."
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                    />
                  ) : active.sampleTests?.[selectedSampleIdx] ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <pre className="rounded bg-surface p-2 font-mono text-ink">
                        {active.sampleTests[selectedSampleIdx].input || '(empty)'}
                      </pre>
                      <pre className="rounded bg-surface p-2 font-mono text-emerald-soft">
                        {active.sampleTests[selectedSampleIdx].expectedOutput || '(empty)'}
                      </pre>
                    </div>
                  ) : (
                    <p className="text-ink-dim">No sample cases available.</p>
                  )}
                </div>
              )}

              {drawerTab === 'sample' && (
                <div>
                  {runningSample ? (
                    <p className="text-cyan">Executing public sample tests…</p>
                  ) : sampleRunResult ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-hud font-bold uppercase ${
                            sampleRunResult.status === 'accepted'
                              ? 'text-emerald-soft'
                              : 'text-danger-soft'
                          }`}
                        >
                          Sample Run: {sampleRunResult.status.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono text-ink-muted">
                          {sampleRunResult.passedCount}/{sampleRunResult.totalCount} passed
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(sampleRunResult.testResults || []).length === 0 ? (
                          <EmptyState
                            compact
                            icon={Terminal}
                            title="No test details returned"
                            description="The run completed without individual case results."
                          />
                        ) : (sampleRunResult.testResults || []).map((tr) => (
                          <div
                            key={tr.index}
                            className={`rounded-lg border p-2 ${
                              tr.status === 'passed'
                                ? 'border-emerald/40 bg-emerald/5'
                                : 'border-danger/40 bg-danger/5'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono">
                              <span>Sample #{tr.index + 1}</span>
                              <span
                                className={
                                  tr.status === 'passed' ? 'text-emerald-soft' : 'text-danger-soft'
                                }
                              >
                                {tr.status} {tr.timeMs != null ? `· ${tr.timeMs}ms` : ''}
                              </span>
                            </div>
                            {tr.stderr && (
                              <p className="mt-1 truncate font-mono text-[11px] text-danger-soft">
                                {tr.stderr}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-ink-dim">
                      Click <strong>Run Samples</strong> to test against public sample cases without
                      penalty.
                    </p>
                  )}
                </div>
              )}

              {drawerTab === 'verdict' && (
                <div>
                  {submitting ? (
                    <p className="text-cyan">Judging submission across sample & hidden cases…</p>
                  ) : lastSubmission ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {lastSubmission.status === 'accepted' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald" />
                          ) : (
                            <XCircle className="h-4 w-4 text-danger" />
                          )}
                          <span
                            className={`font-display text-sm font-bold uppercase ${
                              lastSubmission.status === 'accepted'
                                ? 'text-emerald-soft'
                                : 'text-danger-soft'
                            }`}
                          >
                            {lastSubmission.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="font-mono text-ink-muted">
                          {lastSubmission.passedCount}/{lastSubmission.totalCount} tests passed
                          {lastSubmission.pointsAwarded > 0 && (
                            <span className="ml-2 text-accent">
                              +{lastSubmission.pointsAwarded} pts
                            </span>
                          )}
                        </div>
                      </div>

                      {(lastSubmission.testResults || []).length === 0 ? (
                        <EmptyState
                          compact
                          icon={Terminal}
                          title="No test details available"
                          description="Individual case results were not returned for this submission."
                        />
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {(lastSubmission.testResults || []).map((t) => (
                          <span
                            key={t.index}
                            title={`${t.isHidden ? 'Hidden' : 'Sample'} #${t.index + 1}: ${t.status}`}
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                              t.status === 'passed'
                                ? 'border-emerald/40 bg-emerald/10 text-emerald-soft'
                                : 'border-danger/40 bg-danger/10 text-danger-soft'
                            }`}
                          >
                            {t.isHidden ? `H${t.index + 1}` : `S${t.index + 1}`}: {t.status}
                          </span>
                          ))}
                        </div>
                      )}
                      {(lastSubmission.testResults || []).some((t) => t.diagnostic) && (
                        <div className="space-y-2 border-t border-surface-300/60 pt-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                            Failure details
                          </h3>
                          {(lastSubmission.testResults || [])
                            .filter((t) => t.diagnostic)
                            .map((t) => (
                              <div
                                key={t.index}
                                className="rounded border border-danger/30 bg-danger/5 p-2"
                              >
                                <p className="mb-1 font-mono text-[11px] text-danger-soft">
                                  {t.isHidden ? `Hidden test #${t.index + 1}` : `Sample #${t.index + 1}`}
                                  {' · '}
                                  {t.status.replace(/_/g, ' ')}
                                </p>
                                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] text-ink-muted">
                                  {t.diagnostic}
                                </pre>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  ) : submissionsError ? (
                    <p role="alert" className="text-danger-soft">{submissionsError}</p>
                  ) : !submissionsReady ? (
                    <div className="skeleton h-10" />
                  ) : (
                    <EmptyState
                      compact
                      icon={Code2}
                      title="No submissions yet"
                      description="Submit your solution when ready to score points."
                    />
                  )}
                </div>
              )}

              {drawerTab === 'history' && (
                <div>
                  {submissionsError ? (
                    <p role="alert" className="text-danger-soft">{submissionsError}</p>
                  ) : !submissionsReady ? (
                    <div className="skeleton h-10" />
                  ) : submissions.length === 0 ? (
                    <EmptyState
                      compact
                      icon={History}
                      title="No match history yet"
                      description="Submissions from this match will be listed here."
                    />
                  ) : (
                    <ul className="space-y-1.5">
                      {submissions.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between rounded border border-surface-300/60 bg-surface px-2.5 py-1.5"
                        >
                          <span className="font-mono">
                            {s.language} · {s.passedCount}/{s.totalCount}
                          </span>
                          <span
                            className={
                              s.status === 'accepted' ? 'text-emerald-soft' : 'text-danger-soft'
                            }
                          >
                            {s.status.replace(/_/g, ' ')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize standings panel"
          aria-valuenow={standingsPaneWidth}
          title="Drag to resize; use arrow keys when focused"
          tabIndex={0}
          className="arena-resize-handle hidden lg:block"
          onPointerDown={(event) => handleResizeStart(event, 'standings')}
          onKeyDown={(event) => handleResizeKeyDown(event, 'standings')}
        />

        {/* PANE 3: LIVE LEADERBOARD, OPPONENT PROGRESS & MATCH EVENT FEED */}
        <aside
          className={`min-h-0 flex-col overflow-y-auto border-l border-surface-300/70 bg-surface-50/60 p-4 ${
            mobilePane === 'standings' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-accent" />
              <h2 className="font-hud text-xs font-bold uppercase tracking-widest text-white">
                Live Standings
              </h2>
            </div>
            <span className="font-mono text-[10px] text-ink-dim">
              {leaderboard.length} Players
            </span>
          </div>

          {friendStatusError && (
            <p role="alert" className="mt-2 text-[10px] text-danger-soft">
              Friend request status unavailable: {friendStatusError}
            </p>
          )}

          {leaderboard.length === 0 ? (
            <EmptyState
              compact
              icon={Trophy}
              title="No standings yet"
              description="Player rankings will appear as the match updates."
              className="mt-3 rounded-lg border border-surface-300/60 bg-surface/50"
            />
          ) : (
            <ol className="mt-3 space-y-2.5">
              {leaderboard.map((p, i) => {
              const isMe = p.userId === user?.id;
              const progressPct = Math.round(((p.problemsSolved || 0) / totalProblems) * 100);
              return (
                <li
                  key={p.userId}
                  className={`rounded-xl border p-3 transition ${
                    isMe
                      ? 'border-cyan/50 bg-cyan/10 shadow-cyan-glow'
                      : 'border-surface-300/70 bg-surface/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-xs font-bold ${
                          i === 0 ? 'text-accent' : 'text-ink-dim'
                        }`}
                      >
                        #{i + 1}
                      </span>
                      <span className="text-sm font-semibold text-white truncate max-w-[120px]">
                        {p.displayName}
                      </span>
                      {isMe && (
                        <span className="rounded bg-cyan/20 px-1 py-0.5 font-mono text-[9px] text-cyan">
                          YOU
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-sm font-bold text-accent">{p.score}</span>
                  </div>

                  {/* Opponent/Player Problem Progress Bar */}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isMe ? 'bg-cyan' : 'bg-accent'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-dim">
                    <span>
                      {p.problemsSolved}/{totalProblems} solved · pen {p.penaltySeconds}s
                    </span>
                    <div className="flex gap-1">
                      {(p.problemResults || []).map((pr, idx) => (
                        <span
                          key={pr.problemId || idx}
                          title={`P${idx + 1}: ${pr.status}`}
                          className={`h-2 w-2 rounded-full ${
                            pr.status === 'accepted'
                              ? 'bg-emerald'
                              : pr.status === 'attempted'
                              ? 'bg-accent'
                              : 'bg-surface-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {!isMe && !user?.isTestProfile && (
                    <div className="mt-2 flex justify-end">
                      <FriendRequestButton
                        targetUserId={p.userId}
                        currentUserId={user?.id}
                        status={friendStatuses[p.userId]}
                        disabled={friendStatusLoading}
                        compact
                        onStatusChange={(id, status) =>
                          setFriendStatuses((current) => ({ ...current, [id]: status }))
                        }
                      />
                    </div>
                  )}
                </li>
              );
              })}
            </ol>
          )}

          {/* Match Event Feed */}
          <div className="mt-6 flex-1 border-t border-surface-300/60 pt-4">
            <div className="flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-cyan" />
              <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-white">
                Match Telemetry
              </h3>
            </div>
            {matchEvents.length === 0 ? (
              <EmptyState
                compact
                icon={Terminal}
                title="Awaiting telemetry"
                description="Submission updates will appear here."
                className="mt-2"
              />
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {matchEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className={`rounded-lg border px-2.5 py-2 ${
                      ev.tone === 'emerald'
                        ? 'border-emerald/35 bg-emerald/10 text-emerald-soft'
                        : ev.tone === 'danger'
                        ? 'border-danger/35 bg-danger/10 text-danger-soft'
                        : ev.tone === 'amber'
                        ? 'border-accent/35 bg-accent/10 text-accent'
                        : 'border-cyan/35 bg-cyan/10 text-cyan'
                    }`}
                  >
                    <p className="font-medium">{ev.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 p-4 backdrop-blur-sm">
          <div className="hud-panel-cyan max-w-sm p-6">
            <div className="flex items-center gap-2 text-accent">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-display text-base font-bold uppercase text-white">Reset Code?</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              This will restore the starter template for <strong>{language}</strong> and overwrite your edits for this problem.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="btn-secondary py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmResetTemplate}
                className="btn-danger py-1.5 text-xs"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
