import { useEffect, useState, useCallback, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Terminal,
  Clock,
  Cpu,
} from 'lucide-react';
import { useAudioStore } from '../stores/audioStore';
import { useToastStore } from '../stores/toastStore';
import EmptyState from './EmptyState';

export const LANG_OPTIONS = [
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'javascript', label: 'Node.js', monaco: 'javascript' },
  { id: 'cpp', label: 'C++17', monaco: 'cpp' },
  { id: 'java', label: 'Java', monaco: 'java' },
];

export const STDIO_FALLBACK_CODE = {
  python:
    '# Read from stdin, write to stdout\nimport sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    # Write your solution here\n\nif __name__ == "__main__":\n    solve()\n',
  javascript:
    '// Read from stdin, write to stdout\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim().split(/\\s+/);\n\nfunction solve() {\n  // Write your solution here\n}\n\nsolve();\n',
  cpp:
    '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \n    return 0;\n}\n',
  java:
    'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n\n    }\n}\n',
};

export function getProblemStarterCode(problem, lang) {
  const custom = problem?.starterCode?.[lang];
  if (custom && custom.trim().length > 0) return custom;
  return STDIO_FALLBACK_CODE[lang] || '';
}

export function difficultyBadgeClass(difficulty) {
  switch (difficulty) {
    case 'beginner':
      return 'border-cyan/40 bg-cyan/10 text-cyan';
    case 'easy':
      return 'border-emerald/40 bg-emerald/10 text-emerald-soft';
    case 'medium':
      return 'border-accent/40 bg-accent/10 text-accent';
    case 'hard':
      return 'border-danger/40 bg-danger/10 text-danger-soft';
    case 'advanced':
      return 'border-purple-400/50 bg-purple-500/15 text-purple-300';
    default:
      return 'border-surface-300 bg-surface-100 text-ink-muted';
  }
}

function getDraftKey(scopeKey, problemId, lang) {
  return `codeclash-draft:${scopeKey}:${problemId}:${lang}`;
}

function loadDraft(scopeKey, problemId, lang) {
  try {
    return localStorage.getItem(getDraftKey(scopeKey, problemId, lang));
  } catch {
    return null;
  }
}

function saveDraft(scopeKey, problemId, lang, value) {
  try {
    localStorage.setItem(getDraftKey(scopeKey, problemId, lang), value);
  } catch {
    // ignore storage quota
  }
}

export function defineCodeClashMonacoTheme(monaco) {
  monaco.editor.defineTheme('codeclash-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
      { token: 'keyword', foreground: '00f0ff', fontStyle: 'bold' },
      { token: 'string', foreground: '34d399' },
      { token: 'number', foreground: 'fbbf24' },
      { token: 'type', foreground: '38bdf8' },
      { token: 'function', foreground: 'e2e8f0' },
    ],
    colors: {
      'editor.background': '#070b14',
      'editor.foreground': '#e2e8f0',
      'editorCursor.foreground': '#00f0ff',
      'editor.lineHighlightBackground': '#101829',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#00f0ff',
      'editor.selectionBackground': '#0891b244',
      'editorIndentGuide.background1': '#182238',
    },
  });
}

/**
 * Reusable LeetCode-style Problem + Monaco Editor + Testcase / Test Result Workspace.
 * Used by Practice Arena and Contest Arena.
 */
export default function CodingWorkspace({
  scopeKey,
  problem,
  problemOrder = null,
  problemPoints = null,
  submissions = [],
  submissionsLoading = false,
  submissionsError = null,
  lastSubmission = null,
  sampleRunResult = null,
  runningSample = false,
  submitting = false,
  disabled = false,
  error = null,
  onRun,
  onSubmit,
  rightSidebar = null,
}) {
  const { play } = useAudioStore();

  const [language, setLanguage] = useState('java');
  const [code, setCode] = useState(() => getProblemStarterCode(problem, 'java'));
  const [fontSize, setFontSize] = useState(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('testcase'); // 'testcase' | 'result' | 'submissions'
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState('problem');
  const [lastResultMode, setLastResultMode] = useState('run');

  const editorPaneRef = useRef(null);
  const editorInstanceRef = useRef(null);
  const contextRef = useRef(null);

  // Restore saved code when switching problem or language
  useEffect(() => {
    if (!problem?.id) return;
    const ctx = `${scopeKey}:${problem.id}:${language}`;
    if (contextRef.current !== ctx) {
      contextRef.current = ctx;
      const saved = loadDraft(scopeKey, problem.id, language);
      const latestSub = submissions.find(
        (s) => s.problemId === problem.id && s.language === language && s.sourceCode
      );
      setCode(saved ?? latestSub?.sourceCode ?? getProblemStarterCode(problem, language));
      setSelectedSampleIdx(0);
      setUseCustomInput(false);
      setCustomInput(problem.sampleTests?.[0]?.input ?? '');
    }
  }, [scopeKey, problem, language, submissions]);

  useEffect(() => {
    const onFs = () => {
      setIsFullscreen(document.fullscreenElement === editorPaneRef.current);
      requestAnimationFrame(() => editorInstanceRef.current?.layout());
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleCodeChange = useCallback(
    (val) => {
      const next = val ?? '';
      setCode(next);
      if (problem?.id) {
        saveDraft(scopeKey, problem.id, language, next);
      }
    },
    [scopeKey, problem?.id, language]
  );

  function confirmResetCode() {
    play('click');
    const starter = getProblemStarterCode(problem, language);
    setCode(starter);
    if (problem?.id) {
      saveDraft(scopeKey, problem.id, language, starter);
    }
    setConfirmResetOpen(false);
  }

  async function handleToggleFullscreen() {
    try {
      if (document.fullscreenElement === editorPaneRef.current) {
        await document.exitFullscreen();
      } else if (editorPaneRef.current?.requestFullscreen) {
        await editorPaneRef.current.requestFullscreen();
      }
    } catch (err) {
      useToastStore.getState().push({
        title: 'Fullscreen Unavailable',
        message: err.message || 'Could not toggle fullscreen.',
        variant: 'error',
      });
    }
  }

  async function triggerRun() {
    if (!problem?.id || runningSample || submitting || disabled) return;
    play('click');
    setLastResultMode('run');
    setDrawerTab('result');
    await onRun({
      problemId: problem.id,
      language,
      sourceCode: code,
      customInput: useCustomInput ? customInput : null,
    });
  }

  async function triggerSubmit() {
    if (!problem?.id || submitting || runningSample || disabled) return;
    play('click');
    setLastResultMode('submit');
    setDrawerTab('result');
    await onSubmit({
      problemId: problem.id,
      language,
      sourceCode: code,
    });
  }

  if (!problem) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Cpu className="h-7 w-7 animate-spin text-cyan" />
      </div>
    );
  }

  const samples = problem.sampleTests || [];
  const activeResult =
    drawerTab === 'result'
      ? lastResultMode === 'submit'
        ? lastSubmission || sampleRunResult
        : sampleRunResult || lastSubmission
      : null;

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
      {/* Mobile Pane Switcher */}
      <div className="flex border-b border-surface-300 bg-surface-50 lg:hidden">
        {['problem', 'editor', ...(rightSidebar ? ['standings'] : [])].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePane(tab)}
            className={`flex-1 py-2.5 font-hud text-xs font-bold uppercase tracking-wider ${
              mobilePane === tab ? 'border-b-2 border-cyan bg-cyan/10 text-cyan' : 'text-ink-muted'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className={`grid flex-1 grid-cols-1 lg:overflow-hidden ${rightSidebar ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
        {/* LEFT: PROBLEM STATEMENT */}
        <aside
          className={`overflow-y-auto border-r border-surface-300/70 bg-surface-50/60 p-5 ${
            rightSidebar ? 'lg:col-span-4' : 'lg:col-span-5'
          } ${mobilePane === 'problem' ? 'block' : 'hidden lg:block'}`}
        >
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider ${difficultyBadgeClass(
                      problem.difficulty
                    )}`}
                  >
                    {problem.difficulty}
                  </span>
                  {problem.executionMode === 'function' && (
                    <span className="rounded border border-cyan/30 bg-cyan/5 px-2 py-0.5 font-mono text-[10px] text-cyan">
                      Function Mode
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-ink-muted">
                  {problemPoints ? `${problemPoints} PTS · ` : ''}
                  {problem.timeLimitMs}ms · {problem.memoryLimitMb}MB
                </span>
              </div>

              <h1 className="mt-2.5 font-display text-xl font-bold text-white">
                {problemOrder ? `${problemOrder}. ` : ''}
                {problem.title}
              </h1>

              {(problem.topics?.length > 0 || problem.timeComplexity || problem.spaceComplexity) && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(problem.topics || []).map((t) => (
                    <span
                      key={t}
                      className="rounded bg-surface-100 px-2 py-0.5 font-mono text-[10px] text-ink-dim"
                    >
                      {t}
                    </span>
                  ))}
                  {problem.timeComplexity && (
                    <span className="rounded border border-emerald/30 bg-emerald/10 px-2 py-0.5 font-mono text-[10px] text-emerald-soft">
                      Time: {problem.timeComplexity}
                    </span>
                  )}
                  {problem.spaceComplexity && (
                    <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] text-cyan">
                      Space: {problem.spaceComplexity}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {problem.statement}
            </div>

            {problem.inputFormat && (
              <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                  Input Format
                </h3>
                <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                  {problem.inputFormat}
                </pre>
              </div>
            )}

            {problem.outputFormat && (
              <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-cyan">
                  Output Format
                </h3>
                <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                  {problem.outputFormat}
                </pre>
              </div>
            )}

            {problem.constraints && (
              <div className="rounded-lg border border-surface-300/60 bg-surface/70 p-3.5">
                <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-accent">
                  Constraints
                </h3>
                <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs text-ink-muted">
                  {problem.constraints}
                </pre>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-white">
                Examples ({samples.length})
              </h3>
              {samples.length === 0 ? (
                <EmptyState
                  compact
                  icon={Terminal}
                  title="No examples available"
                  description="This problem has no visible sample inputs."
                  className="rounded-lg border border-surface-300/60 bg-surface/60"
                />
              ) : (
                samples.map((t, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-surface-300/70 bg-surface p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-hud font-bold uppercase text-cyan">Example {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(t.input).catch(() => {});
                          setCopiedIdx(i);
                          setTimeout(() => setCopiedIdx(null), 1500);
                        }}
                        className="flex items-center gap-1 text-[11px] text-ink-dim hover:text-cyan"
                      >
                        {copiedIdx === i ? (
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
                      {t.input === '' ? '(empty string)' : t.input}
                    </pre>
                    <p className="mt-2 font-hud text-[10px] uppercase tracking-wider text-ink-dim">
                      Expected Output
                    </p>
                    <pre className="mt-1 overflow-x-auto rounded bg-surface-100 p-2 font-mono text-emerald-soft">
                      {t.expectedOutput === '' ? '(empty string)' : t.expectedOutput}
                    </pre>
                    {t.explanation && <p className="mt-2 text-ink-muted">{t.explanation}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* CENTER/RIGHT: MONACO EDITOR + TESTCASE / TEST RESULT DRAWER */}
        <div
          ref={editorPaneRef}
          className={`flex flex-col bg-surface lg:overflow-hidden ${
            rightSidebar ? 'lg:col-span-5' : 'lg:col-span-7'
          } ${mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'}`}
        >
          {/* Toolbar */}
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
                onClick={() => setConfirmResetOpen(true)}
                title="Reset Code"
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen editor'}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                className="btn-secondary py-1.5 text-xs"
                disabled={runningSample || submitting || disabled}
                onClick={triggerRun}
              >
                <Play className="h-3.5 w-3.5 text-cyan" />
                {runningSample ? 'Running…' : 'Run'}
              </button>
              <button
                type="button"
                className="btn-primary py-1.5 text-xs"
                disabled={submitting || runningSample || disabled}
                onClick={triggerSubmit}
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Submitting…' : 'Submit'}
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="min-h-[340px] flex-1">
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

          {/* Bottom Drawer: Testcase / Test Result / Submissions */}
          <div className="border-t border-surface-300/80 bg-surface-50/95">
            <div className="flex items-center justify-between border-b border-surface-300/60 px-3 py-1.5">
              <div className="flex items-center gap-1">
                {[
                  { id: 'testcase', label: 'Testcase' },
                  { id: 'result', label: 'Test Result' },
                  { id: 'submissions', label: `Submissions (${submissions.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTab(t.id)}
                    className={`rounded px-2.5 py-1 font-hud text-xs font-bold uppercase tracking-wider transition ${
                      drawerTab === t.id ? 'bg-cyan/15 text-cyan' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="hidden font-mono text-[10px] text-ink-dim sm:inline">
                Code auto-saved locally
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto p-3 text-xs">
              {error && (
                <div className="mb-2 rounded border border-danger/50 bg-danger/10 px-3 py-2 text-danger-soft">
                  {error}
                </div>
              )}

              {drawerTab === 'testcase' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {samples.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setUseCustomInput(false);
                          setSelectedSampleIdx(idx);
                        }}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                          !useCustomInput && selectedSampleIdx === idx
                            ? 'border-cyan bg-cyan/15 text-cyan'
                            : 'border-surface-300 bg-surface text-ink-muted hover:text-ink'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setUseCustomInput(true)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                        useCustomInput
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-surface-300 bg-surface text-ink-muted hover:text-ink'
                      }`}
                    >
                      + Custom Input
                    </button>
                  </div>

                  {useCustomInput ? (
                    <div>
                      <label htmlFor="custom-stdin" className="font-hud text-[10px] uppercase tracking-wider text-ink-dim">
                        Custom Stdin Input (supports empty input)
                      </label>
                      <textarea
                        id="custom-stdin"
                        rows={3}
                        className="input mt-1 font-mono text-xs"
                        placeholder="Enter test input matching problem Input Format..."
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                      />
                    </div>
                  ) : samples[selectedSampleIdx] ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <p className="font-hud text-[10px] uppercase tracking-wider text-ink-dim">Input</p>
                        <pre className="mt-1 rounded bg-surface p-2 font-mono text-ink">
                          {samples[selectedSampleIdx].input === '' ? '(empty string)' : samples[selectedSampleIdx].input}
                        </pre>
                      </div>
                      <div>
                        <p className="font-hud text-[10px] uppercase tracking-wider text-ink-dim">Expected Output</p>
                        <pre className="mt-1 rounded bg-surface p-2 font-mono text-emerald-soft">
                          {samples[selectedSampleIdx].expectedOutput === ''
                            ? '(empty string)'
                            : samples[selectedSampleIdx].expectedOutput}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <p className="text-ink-dim">No sample cases found. Use Custom Input to run.</p>
                  )}
                </div>
              )}

              {drawerTab === 'result' && (
                <div>
                  {runningSample || submitting ? (
                    <div className="flex items-center gap-2 py-4 text-cyan">
                      <Terminal className="h-4 w-4 animate-pulse" />
                      <span>
                        {submitting
                          ? 'Judging submission across sample and hidden test cases…'
                          : 'Executing code against test cases…'}
                      </span>
                    </div>
                  ) : activeResult ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {['accepted', 'ran'].includes(activeResult.status) ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald" />
                          ) : (
                            <XCircle className="h-4 w-4 text-danger" />
                          )}
                          <span
                            className={`font-display text-sm font-bold uppercase ${
                              ['accepted', 'ran'].includes(activeResult.status)
                                ? 'text-emerald-soft'
                                : 'text-danger-soft'
                            }`}
                          >
                            {activeResult.isCustomInput
                              ? 'Custom Input Executed'
                              : activeResult.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <span className="font-mono text-ink-muted">
                          {activeResult.passedCount}/{activeResult.totalCount} passed
                          {activeResult.pointsAwarded > 0 && (
                            <span className="ml-2 text-accent">+{activeResult.pointsAwarded} pts</span>
                          )}
                        </span>
                      </div>

                      {(activeResult.testResults || []).length === 0 ? (
                        <EmptyState
                          compact
                          icon={Terminal}
                          title="No test details returned"
                          description="The run completed without individual case results."
                        />
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(activeResult.testResults || []).map((tr) => (
                          <div
                            key={tr.index}
                            className={`rounded-lg border p-2.5 ${
                              ['passed', 'ran'].includes(tr.status)
                                ? 'border-emerald/40 bg-emerald/5'
                                : 'border-danger/40 bg-danger/5'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono text-[11px]">
                              <span>
                                {activeResult.isCustomInput
                                  ? 'Custom Input'
                                  : tr.isHidden
                                  ? `Hidden #${tr.index + 1}`
                                  : `Case #${tr.index + 1}`}
                              </span>
                              <span
                                className={
                                  ['passed', 'ran'].includes(tr.status) ? 'text-emerald-soft' : 'text-danger-soft'
                                }
                              >
                                {tr.status.replace(/_/g, ' ')}
                                {tr.timeMs != null ? ` · ${tr.timeMs}ms` : ''}
                              </span>
                            </div>

                            {!tr.isHidden && tr.stdout !== undefined && (
                              <div className="mt-1.5 space-y-1 font-mono text-[11px]">
                                <p className="text-ink-dim">
                                  Stdout: <span className="text-ink">{tr.stdout === '' ? '(empty)' : tr.stdout}</span>
                                </p>
                                {tr.expectedOutput !== null && tr.expectedOutput !== undefined && (
                                  <p className="text-ink-dim">
                                    Expected:{' '}
                                    <span className="text-emerald-soft">
                                      {tr.expectedOutput === '' ? '(empty)' : tr.expectedOutput}
                                    </span>
                                  </p>
                                )}
                              </div>
                            )}

                            {(tr.stderr || tr.diagnostic) && (
                              <pre className="mt-1.5 max-h-24 overflow-auto whitespace-pre-wrap break-words rounded bg-surface p-1.5 font-mono text-[11px] text-danger-soft">
                                {tr.stderr || tr.diagnostic}
                              </pre>
                            )}
                          </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="py-3 text-ink-dim">
                      Click <strong>Run</strong> to test sample/custom inputs or <strong>Submit</strong> to grade all test cases.
                    </p>
                  )}
                </div>
              )}

              {drawerTab === 'submissions' && (
                <div>
                  {submissionsError ? (
                    <p role="alert" className="py-3 text-danger-soft">{submissionsError}</p>
                  ) : submissionsLoading ? (
                    <div className="skeleton h-10" />
                  ) : submissions.length === 0 ? (
                    <EmptyState
                      compact
                      icon={Terminal}
                      title="No submissions yet"
                      description="Submit your solution to start a coding history."
                    />
                  ) : (
                    <ul className="space-y-1.5">
                      {submissions.map((s) => (
                        <li
                          key={s.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-surface-300/60 bg-surface px-3 py-2"
                        >
                          <div className="flex items-center gap-3 font-mono">
                            <span
                              className={
                                s.status === 'accepted' ? 'font-bold text-emerald-soft' : 'font-bold text-danger-soft'
                              }
                            >
                              {s.status.replace(/_/g, ' ').toUpperCase()}
                            </span>
                            <span className="text-ink-muted">
                              {s.language} · {s.passedCount}/{s.totalCount}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            {s.submittedAt && (
                              <span className="flex items-center gap-1 font-mono text-[10px] text-ink-dim">
                                <Clock className="h-3 w-3" />
                                {new Date(s.submittedAt).toLocaleTimeString()}
                              </span>
                            )}
                            {s.sourceCode && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLanguage(s.language);
                                  setCode(s.sourceCode);
                                }}
                                className="text-[11px] text-cyan hover:underline"
                              >
                                Load Code
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* OPTIONAL RIGHT SIDEBAR (e.g. Contest Leaderboard) */}
        {rightSidebar && (
          <aside
            className={`flex flex-col overflow-y-auto border-l border-surface-300/70 bg-surface-50/60 p-4 lg:col-span-3 ${
              mobilePane === 'standings' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {rightSidebar}
          </aside>
        )}
      </div>

      {/* Reset Code Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 p-4 backdrop-blur-sm">
          <div className="hud-panel-cyan max-w-sm p-6">
            <div className="flex items-center gap-2 text-accent">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-display text-base font-bold uppercase text-white">Reset Code?</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              This will restore the starter template for <strong>{language}</strong> and overwrite your current editor changes for this question.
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
                onClick={confirmResetCode}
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
