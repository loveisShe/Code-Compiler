import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  Play,
  Send,
  Loader2,
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Terminal,
  FileText,
} from 'lucide-react';
import { problemsApi, testCasesApi, compilerApi, submissionsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import CodeEditor from '../components/CodeEditor';
import HistoryDrawer from '../components/HistoryDrawer';

const LANGUAGE_OPTIONS = [
  { value: 'javascript', label: 'JavaScript (Node.js)' },
  { value: 'python', label: 'Python 3' },
  { value: 'cpp', label: 'C++ (GCC)' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C (GCC)' },
];

const DEFAULT_STARTER_CODE = {
  javascript: `// Read from stdin using fs.readFileSync(0, 'utf8')\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\nconsole.log(input || 'Hello from JavaScript');`,
  python: `import sys\n\ndata = sys.stdin.read().strip()\nprint(data if data else "Hello from Python")`,
  cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    cout << "Hello from C++" << endl;\n    return 0;\n}`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java");\n    }\n}`,
  c: `#include <stdio.h>\n\nint main() {\n    printf("Hello from C\\n");\n    return 0;\n}`,
};

export default function CompilerWorkspacePage() {
  const { problemId } = useParams();
  const location = useLocation();
  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [problem, setProblem] = useState(null);
  const [publicTestCases, setPublicTestCases] = useState([]);
  const [problemLoading, setProblemLoading] = useState(Boolean(problemId));
  const [problemError, setProblemError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const languageRef = useRef(language);
  languageRef.current = language;
  const loadedSubmissionRef = useRef(location.state?.loadedSubmission);
  loadedSubmissionRef.current = location.state?.loadedSubmission;
  const [code, setCode] = useState(DEFAULT_STARTER_CODE.javascript);
  const [stdin, setStdin] = useState('');

  const [consoleTab, setConsoleTab] = useState('output'); // 'output' | 'stdin'
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execState, setExecState] = useState(null); // { mode: 'run'|'submit'|'error', ... }

  const [historyOpen, setHistoryOpen] = useState(false);

  const getStarterForLanguage = useCallback(
    (lang, prob) => {
      const fromProblem = prob?.starterCode?.[lang];
      if (typeof fromProblem === 'string' && fromProblem.trim().length > 0) {
        return fromProblem;
      }
      return DEFAULT_STARTER_CODE[lang] || '';
    },
    []
  );

  // Load problem details & public test cases when problemId is present
  useEffect(() => {
    let active = true;

    async function loadProblemData() {
      if (!problemId) {
        setProblem(null);
        setPublicTestCases([]);
        setProblemLoading(false);
        setProblemError('');
        return;
      }

      setProblemLoading(true);
      setProblemError('');

      try {
        const [probRes, tcRes] = await Promise.all([
          problemsApi.getById(problemId),
          testCasesApi.getPublicByProblemId(problemId).catch(() => ({ testCases: [] })),
        ]);
        if (!active) return;

        const loadedProb = probRes?.problem || null;
        setProblem(loadedProb);
        const testCases = Array.isArray(tcRes?.testCases) ? tcRes.testCases : [];
        setPublicTestCases(testCases);

        if (testCases.length > 0 && testCases[0].input !== undefined) {
          setStdin(testCases[0].input);
        }

        // Only apply starter code if no submission was passed in router state
        if (!loadedSubmissionRef.current && loadedProb) {
          setCode(getStarterForLanguage(languageRef.current, loadedProb));
        }
      } catch (err) {
        if (active) setProblemError(err.message || 'Failed to load problem');
      } finally {
        if (active) setProblemLoading(false);
      }
    }

    loadProblemData();
    return () => {
      active = false;
    };
  }, [problemId, getStarterForLanguage]);

  // Load submission passed from /history page if any
  useEffect(() => {
    const incoming = location.state?.loadedSubmission;
    if (incoming && incoming.code) {
      if (incoming.language) setLanguage(incoming.language);
      setCode(incoming.code);
      setExecState(null);
      showToast('Submission loaded into editor', 'info');
    }
  }, [location.state, showToast]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    setCode(getStarterForLanguage(nextLang, problem));
    setExecState(null);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Code copied to clipboard', 'success');
    } catch {
      showToast('Failed to copy code', 'error');
    }
  };

  const handleResetCode = () => {
    setCode(getStarterForLanguage(language, problem));
    setExecState(null);
    showToast('Editor reset to starter template', 'info');
  };

  const handleRunCode = useCallback(async () => {
    if (!code.trim()) {
      showToast('Enter code before running', 'error');
      return;
    }

    setRunning(true);
    setConsoleTab('output');
    setExecState({ mode: 'running', action: 'run' });

    try {
      const data = await compilerApi.run(
        { code, language, input: stdin, problemId },
        token
      );
      const result = data?.result || {};
      const statusStr = (result.status || '').toLowerCase();
      const hasError =
        Boolean(result.compileOutput) ||
        Boolean(result.error) ||
        (statusStr && statusStr !== 'accepted');

      setExecState({
        mode: 'run',
        hasError,
        status: result.status || 'Completed',
        output: result.output ?? '',
        error: result.error ?? '',
        compileOutput: result.compileOutput ?? '',
        message: result.message ?? '',
        executionTime: result.executionTime,
        memory: result.memory,
      });

      if (hasError) {
        showToast(result.status || 'Execution finished with errors', 'error');
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setExecState({
        mode: 'error',
        errorMessage: err.message || 'Execution failed',
      });
      showToast(err.message || 'Execution failed', 'error');
    } finally {
      setRunning(false);
    }
  }, [code, language, stdin, problemId, token, logout, showToast]);

  const handleSubmitCode = async () => {
    if (!problemId) return;
    if (!code.trim()) {
      showToast('Enter code before submitting', 'error');
      return;
    }

    setSubmitting(true);
    setConsoleTab('output');
    setExecState({ mode: 'running', action: 'submit' });

    try {
      const data = await submissionsApi.submit({ problemId, language, code }, token);
      const evalInfo = data?.evaluation || {};
      const verdict = evalInfo.verdict || data?.submission?.status || 'Evaluated';
      const isAccepted = verdict === 'Accepted';

      setExecState({
        mode: 'submit',
        hasError: !isAccepted,
        verdict,
        passedCount: evalInfo.passedCount,
        totalTestCases: evalInfo.totalTestCases,
        executionTime: evalInfo.executionTime,
      });

      showToast(
        isAccepted ? 'Submission accepted' : `Submission verdict: ${verdict}`,
        isAccepted ? 'success' : 'error'
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setExecState({
        mode: 'error',
        errorMessage: err.message || 'Submission failed',
      });
      showToast(err.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadFromHistory = (sub) => {
    if (sub.language) setLanguage(sub.language);
    setCode(sub.code || '');
    setExecState(null);
    showToast('Loaded submission into editor', 'info');
  };

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'badge badge-easy';
    if (diff === 'Medium') return 'badge badge-medium';
    if (diff === 'Hard') return 'badge badge-hard';
    return 'badge';
  };

  const languageSelector = (
    <select
      className="select mono"
      style={{ height: '32px', fontSize: '12.5px' }}
      value={language}
      onChange={(e) => handleLanguageChange(e.target.value)}
      aria-label="Select programming language"
    >
      {LANGUAGE_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="ide-page">
      <Navbar
        rightSlot={languageSelector}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      {/* IDE Action Sub-bar */}
      <div className="ide-subbar">
        <div className="ide-subbar-left">
          <Link to="/problems" className="btn btn-sm btn-ghost">
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Problems</span>
          </Link>
          <span style={{ color: 'var(--border-strong)' }}>/</span>
          {problemId ? (
            problemLoading ? (
              <div className="skeleton" style={{ height: '16px', width: '180px' }} />
            ) : problem ? (
              <>
                {problem.sheetOrder !== undefined && (
                  <span className="mono" style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                    #{problem.sheetOrder}
                  </span>
                )}
                <span className="ide-problem-title">{problem.title}</span>
                <span className={getDiffClass(problem.difficulty)}>{problem.difficulty}</span>
              </>
            ) : (
              <span className="ide-problem-title">Problem</span>
            )
          ) : (
            <span className="ide-problem-title">Compiler Scratchpad</span>
          )}
        </div>

        <div className="ide-subbar-right">
          <button
            type="button"
            className="btn btn-run"
            onClick={handleRunCode}
            disabled={running || submitting}
          >
            {running ? (
              <Loader2 size={14} strokeWidth={1.5} className="spin" />
            ) : (
              <Play size={14} strokeWidth={1.5} />
            )}
            <span>{running ? 'Running...' : 'Run Code'}</span>
            <span className="kbd-hint">Ctrl+Enter</span>
          </button>

          {problemId && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmitCode}
              disabled={running || submitting || Boolean(problemError)}
              title="Evaluate against problem test cases"
            >
              {submitting ? (
                <Loader2 size={14} strokeWidth={1.5} className="spin" />
              ) : (
                <Send size={13} strokeWidth={1.5} />
              )}
              <span>{submitting ? 'Evaluating...' : 'Submit'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split-Pane Workspace */}
      <div className={`ide-grid${problemId ? ' with-problem' : ''}`}>
        {/* Optional Problem Statement Pane */}
        {problemId && (
          <section className="pane" aria-label="Problem Statement">
            <div className="pane-header">
              <span className="pane-title">
                <FileText size={13} strokeWidth={1.5} />
                <span>Description</span>
              </span>
              {problem?.leetcodeUrl && (
                <a
                  href={problem.leetcodeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm btn-ghost"
                >
                  <span>Reference</span>
                  <ExternalLink size={12} strokeWidth={1.5} />
                </a>
              )}
            </div>

            <div className="pane-body">
              {problemLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div className="skeleton" style={{ height: '22px', width: '70%' }} />
                  <div className="skeleton" style={{ height: '14px', width: '40%' }} />
                  <div className="skeleton" style={{ height: '80px', width: '100%' }} />
                </div>
              ) : problemError ? (
                <div className="inline-error">
                  <AlertCircle size={15} strokeWidth={1.5} style={{ flexShrink: 0 }} />
                  <span>{problemError}</span>
                </div>
              ) : problem ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <h1 style={{ fontSize: '18px', fontWeight: 600, letterSpacing: '-0.02em', marginBottom: '8px' }}>
                      {problem.title}
                    </h1>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <span className={getDiffClass(problem.difficulty)}>{problem.difficulty}</span>
                      {(problem.topics || []).map((t) => (
                        <span key={t} className="badge">{t}</span>
                      ))}
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', lineHeight: 1.65 }}>
                    {problem.description}
                  </p>

                  {Array.isArray(problem.examples) && problem.examples.length > 0 && (
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                        Examples
                      </div>
                      {problem.examples.map((ex, i) => (
                        <div key={i} className="output-block" style={{ marginBottom: '8px' }}>
                          <div><strong>Input:</strong> {ex.input}</div>
                          <div><strong>Output:</strong> {ex.output}</div>
                          {ex.explanation && (
                            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                              Explanation: {ex.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(problem.constraints) && problem.constraints.length > 0 && (
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                        Constraints
                      </div>
                      <ul style={{ paddingLeft: '18px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        {problem.constraints.map((c, i) => (
                          <li key={i} className="mono" style={{ fontSize: '12px', marginBottom: '4px' }}>
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {publicTestCases.length > 0 && (
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                        Sample Test Cases ({publicTestCases.length})
                      </div>
                      {publicTestCases.map((tc, idx) => (
                        <div
                          key={tc._id || idx}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: '6px',
                            padding: '10px',
                            marginBottom: '8px',
                            background: 'var(--bg-app)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                              Case {idx + 1}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setStdin(tc.input);
                                setConsoleTab('stdin');
                                showToast('Loaded test case into stdin', 'info');
                              }}
                            >
                              Use Input
                            </button>
                          </div>
                          <div className="mono" style={{ fontSize: '12px', whiteSpace: 'pre-wrap' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Input: </span>
                            {tc.input}
                          </div>
                          <div className="mono" style={{ fontSize: '12px', whiteSpace: 'pre-wrap', marginTop: '4px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Expected: </span>
                            {tc.expectedOutput}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </section>
        )}

        {/* Code Editor Pane */}
        <CodeEditor
          code={code}
          onChange={setCode}
          onRun={handleRunCode}
          onCopy={handleCopyCode}
          onReset={handleResetCode}
          language={language}
        />

        {/* Right I/O Console Pane */}
        <section className="pane" aria-label="I/O Console">
          <div className="pane-header">
            <div className="console-tabs">
              <button
                type="button"
                className={`console-tab${consoleTab === 'output' ? ' active' : ''}`}
                onClick={() => setConsoleTab('output')}
              >
                Output
              </button>
              <button
                type="button"
                className={`console-tab${consoleTab === 'stdin' ? ' active' : ''}`}
                onClick={() => setConsoleTab('stdin')}
              >
                Standard Input (stdin)
              </button>
            </div>

            {execState?.mode === 'run' && (
              <span className={`badge ${execState.hasError ? 'badge-error' : 'badge-accepted'}`}>
                {execState.status}
              </span>
            )}
            {execState?.mode === 'submit' && (
              <span className={`badge ${execState.hasError ? 'badge-error' : 'badge-accepted'}`}>
                {execState.verdict}
              </span>
            )}
          </div>

          <div className="pane-body">
            {consoleTab === 'stdin' ? (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label
                  htmlFor="stdin-box"
                  style={{ fontSize: '12px', color: 'var(--text-muted)' }}
                >
                  Input passed to standard input (stdin) when clicking Run Code:
                </label>
                <textarea
                  id="stdin-box"
                  className="stdin-textarea"
                  style={{ flex: 1 }}
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder="Enter custom test input here..."
                  spellCheck={false}
                />
              </div>
            ) : !execState ? (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  color: 'var(--text-dim)',
                  textAlign: 'center',
                }}
              >
                <Terminal size={20} strokeWidth={1.5} />
                <p style={{ fontSize: '13px', maxWidth: '280px' }}>
                  Click Run Code (Ctrl + Enter) to test with custom stdin{problemId ? ', or Submit to evaluate against test cases' : ''}.
                </p>
              </div>
            ) : execState.mode === 'running' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', padding: '12px 0' }}>
                <Loader2 size={16} strokeWidth={1.5} className="spin" />
                <span style={{ fontSize: '13px' }}>
                  {execState.action === 'submit'
                    ? 'Evaluating solution against test cases...'
                    : 'Executing code...'}
                </span>
              </div>
            ) : execState.mode === 'error' ? (
              <div className="output-block error">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', fontWeight: 600 }}>
                  <AlertCircle size={14} strokeWidth={1.5} />
                  <span>Error</span>
                </div>
                {execState.errorMessage}
              </div>
            ) : execState.mode === 'submit' ? (
              <div>
                <div className="meta-strip">
                  <span className={`badge ${execState.hasError ? 'badge-error' : 'badge-accepted'}`}>
                    {execState.hasError ? (
                      <AlertCircle size={12} strokeWidth={1.5} />
                    ) : (
                      <CheckCircle2 size={12} strokeWidth={1.5} />
                    )}
                    <span>{execState.verdict}</span>
                  </span>
                  {execState.passedCount !== undefined && execState.totalTestCases !== undefined && (
                    <span className="badge mono">
                      Test Cases: {execState.passedCount} / {execState.totalTestCases}
                    </span>
                  )}
                  {execState.executionTime !== undefined && execState.executionTime !== null && (
                    <span className="badge mono">
                      Runtime: {String(execState.executionTime).toLowerCase().includes('ms')
                        ? execState.executionTime
                        : `${execState.executionTime} ms`}
                    </span>
                  )}
                </div>
                <div className={`output-block${execState.hasError ? ' error' : ''}`}>
                  {execState.hasError
                    ? `Verdict: ${execState.verdict} (${execState.passedCount ?? 0} of ${execState.totalTestCases ?? 0} test cases passed).`
                    : `All ${execState.totalTestCases} test cases passed.`}
                </div>
              </div>
            ) : (
              <div>
                <div className="meta-strip">
                  <span className={`badge ${execState.hasError ? 'badge-error' : 'badge-accepted'}`}>
                    {execState.status}
                  </span>
                  {execState.executionTime !== undefined && execState.executionTime !== null && execState.executionTime !== '' && (
                    <span className="badge mono">Time: {execState.executionTime} ms</span>
                  )}
                  {execState.memory !== undefined && execState.memory !== null && execState.memory !== '' && (
                    <span className="badge mono">Memory: {execState.memory} KB</span>
                  )}
                </div>

                {execState.compileOutput && (
                  <>
                    <div style={{ fontSize: '12px', color: 'var(--status-error-text)', marginBottom: '4px', fontWeight: 500 }}>
                      Compiler Output
                    </div>
                    <pre className="output-block error">{execState.compileOutput}</pre>
                  </>
                )}

                {execState.error && (
                  <>
                    <div style={{ fontSize: '12px', color: 'var(--status-error-text)', marginBottom: '4px', fontWeight: 500 }}>
                      Standard Error (stderr)
                    </div>
                    <pre className="output-block error">{execState.error}</pre>
                  </>
                )}

                {execState.message && (
                  <>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 500 }}>
                      System Message
                    </div>
                    <pre className="output-block">{execState.message}</pre>
                  </>
                )}

                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 500 }}>
                  Standard Output (stdout)
                </div>
                <pre className="output-block">
                  {execState.output !== '' ? execState.output : '(No output)'}
                </pre>
              </div>
            )}
          </div>
        </section>
      </div>

      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onLoadSubmission={handleLoadFromHistory}
        problemId={problemId || ''}
        token={token}
      />
    </div>
  );
}
