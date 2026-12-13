import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  ArrowRight,
  Code2,
  Play,
  CheckCircle2,
  ListChecks,
  Clock,
  BarChart3,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import '../styles/landing.css';

const EDITOR_PREVIEWS = {
  cpp: {
    label: 'C++',
    file: 'two_sum.cpp',
    runtime: '12 ms',
    memory: '10.4 MB',
    stdout: '[0, 1]',
    lines: [
      [
        { cls: 'tok-kw', text: 'class ' },
        { cls: 'tok-type', text: 'Solution ' },
        { cls: 'tok-plain', text: '{' },
      ],
      [{ cls: 'tok-kw', text: 'public:' }],
      [
        { cls: 'tok-plain', text: '  ' },
        { cls: 'tok-type', text: 'vector<int> ' },
        { cls: 'tok-fn', text: 'twoSum' },
        { cls: 'tok-plain', text: '(' },
        { cls: 'tok-type', text: 'vector<int>& ' },
        { cls: 'tok-plain', text: 'nums, ' },
        { cls: 'tok-type', text: 'int ' },
        { cls: 'tok-plain', text: 'target) {' },
      ],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-type', text: 'unordered_map<int, int> ' },
        { cls: 'tok-plain', text: 'seen;' },
      ],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'for ' },
        { cls: 'tok-plain', text: '(' },
        { cls: 'tok-type', text: 'int ' },
        { cls: 'tok-plain', text: 'i = ' },
        { cls: 'tok-num', text: '0' },
        { cls: 'tok-plain', text: '; i < nums.size(); ++i) {' },
      ],
      [
        { cls: 'tok-plain', text: '      ' },
        { cls: 'tok-type', text: 'int ' },
        { cls: 'tok-plain', text: 'need = target - nums[i];' },
      ],
      [
        { cls: 'tok-plain', text: '      ' },
        { cls: 'tok-kw', text: 'if ' },
        { cls: 'tok-plain', text: '(seen.count(need)) ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '{seen[need], i};' },
      ],
      [{ cls: 'tok-plain', text: '      seen[nums[i]] = i;' }],
      [{ cls: 'tok-plain', text: '    }' }],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '{};' },
      ],
      [{ cls: 'tok-plain', text: '  }' }],
      [{ cls: 'tok-plain', text: '};' }],
    ],
  },
  python: {
    label: 'Python',
    file: 'two_sum.py',
    runtime: '28 ms',
    memory: '14.2 MB',
    stdout: '[0, 1]',
    lines: [
      [
        { cls: 'tok-kw', text: 'def ' },
        { cls: 'tok-fn', text: 'two_sum' },
        { cls: 'tok-plain', text: '(nums: ' },
        { cls: 'tok-type', text: 'list[int]' },
        { cls: 'tok-plain', text: ', target: ' },
        { cls: 'tok-type', text: 'int' },
        { cls: 'tok-plain', text: ') -> ' },
        { cls: 'tok-type', text: 'list[int]' },
        { cls: 'tok-plain', text: ':' },
      ],
      [{ cls: 'tok-plain', text: '    seen = {}' }],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'for ' },
        { cls: 'tok-plain', text: 'idx, val ' },
        { cls: 'tok-kw', text: 'in ' },
        { cls: 'tok-fn', text: 'enumerate' },
        { cls: 'tok-plain', text: '(nums):' },
      ],
      [{ cls: 'tok-plain', text: '        need = target - val' }],
      [
        { cls: 'tok-plain', text: '        ' },
        { cls: 'tok-kw', text: 'if ' },
        { cls: 'tok-plain', text: 'need ' },
        { cls: 'tok-kw', text: 'in ' },
        { cls: 'tok-plain', text: 'seen:' },
      ],
      [
        { cls: 'tok-plain', text: '            ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '[seen[need], idx]' },
      ],
      [{ cls: 'tok-plain', text: '        seen[val] = idx' }],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '[]' },
      ],
    ],
  },
  javascript: {
    label: 'JavaScript',
    file: 'twoSum.js',
    runtime: '19 ms',
    memory: '41.8 MB',
    stdout: '[0, 1]',
    lines: [
      [
        { cls: 'tok-kw', text: 'function ' },
        { cls: 'tok-fn', text: 'twoSum' },
        { cls: 'tok-plain', text: '(nums, target) {' },
      ],
      [
        { cls: 'tok-plain', text: '  ' },
        { cls: 'tok-kw', text: 'const ' },
        { cls: 'tok-plain', text: 'seen = ' },
        { cls: 'tok-kw', text: 'new ' },
        { cls: 'tok-type', text: 'Map' },
        { cls: 'tok-plain', text: '();' },
      ],
      [
        { cls: 'tok-plain', text: '  ' },
        { cls: 'tok-kw', text: 'for ' },
        { cls: 'tok-plain', text: '(' },
        { cls: 'tok-kw', text: 'let ' },
        { cls: 'tok-plain', text: 'i = ' },
        { cls: 'tok-num', text: '0' },
        { cls: 'tok-plain', text: '; i < nums.length; i++) {' },
      ],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'const ' },
        { cls: 'tok-plain', text: 'need = target - nums[i];' },
      ],
      [
        { cls: 'tok-plain', text: '    ' },
        { cls: 'tok-kw', text: 'if ' },
        { cls: 'tok-plain', text: '(seen.has(need)) ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '[seen.get(need), i];' },
      ],
      [{ cls: 'tok-plain', text: '    seen.set(nums[i], i);' }],
      [{ cls: 'tok-plain', text: '  }' }],
      [
        { cls: 'tok-plain', text: '  ' },
        { cls: 'tok-kw', text: 'return ' },
        { cls: 'tok-plain', text: '[];' },
      ],
      [{ cls: 'tok-plain', text: '}' }],
    ],
  },
};

const FEATURES = [
  {
    icon: ListChecks,
    title: 'Structured DSA Problems',
    description:
      'Practice through an ordered curriculum organized by topic—from fundamentals and arrays to trees, graphs, and dynamic programming.',
  },
  {
    icon: Code2,
    title: 'Multi-language Code Editor',
    description:
      'Write clean code in C, C++, Java, Python, and JavaScript inside a distraction-free Monaco editor with keyboard shortcuts.',
  },
  {
    icon: Play,
    title: 'Instant Code Execution',
    description:
      'Test ideas against custom standard input in seconds with clear stdout, stderr, and compiler diagnostics.',
  },
  {
    icon: CheckCircle2,
    title: 'Test Case Validation',
    description:
      'Submit solutions for automated evaluation across public and hidden test cases with exact pass counts and verdicts.',
  },
  {
    icon: Clock,
    title: 'Submission History',
    description:
      'Review past verdicts, runtime measurements, and reload any previous submission directly back into the editor.',
  },
  {
    icon: BarChart3,
    title: 'Progress Tracking',
    description:
      'Monitor solved counts across topics and difficulty levels so you always know what you have mastered and what comes next.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Choose a problem.',
    description:
      'Browse topics in order, filter by difficulty or status, or jump straight into a blank compiler scratchpad.',
  },
  {
    num: '02',
    title: 'Write and execute your solution.',
    description:
      'Select your language, test edge cases with custom stdin using Run Code, then submit against full test suites.',
  },
  {
    num: '03',
    title: 'Review your results and improve.',
    description:
      'Inspect compiler output, execution time, and past attempts in submission history to refine your approach.',
  },
];

const SAMPLE_PROBLEMS = [
  { order: '001', title: 'Two Sum', topic: 'Arrays & Hashing', difficulty: 'Easy' },
  { order: '014', title: 'Best Time to Buy and Sell Stock', topic: 'Arrays', difficulty: 'Easy' },
  { order: '056', title: 'Binary Search', topic: 'Binary Search', difficulty: 'Easy' },
  { order: '112', title: 'Longest Substring Without Repeating Characters', topic: 'Sliding Window', difficulty: 'Medium' },
  { order: '164', title: 'Merge Intervals', topic: 'Sorting & Intervals', difficulty: 'Medium' },
  { order: '389', title: 'Edit Distance', topic: 'Dynamic Programming', difficulty: 'Hard' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeLang, setActiveLang] = useState('cpp');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const preview = EDITOR_PREVIEWS[activeLang];

  const getDiffClass = (difficulty) => {
    if (difficulty === 'Easy') return 'lp-diff lp-diff-easy';
    if (difficulty === 'Medium') return 'lp-diff lp-diff-medium';
    return 'lp-diff lp-diff-hard';
  };

  return (
    <div className="lp-root">
      {/* 1. NAVBAR */}
      <header className="lp-header">
        <div className="lp-container">
          <div className="lp-nav">
            <Link to="/" className="lp-brand">
              <span className="lp-brand-mark" aria-hidden="true">
                <Terminal size={15} strokeWidth={1.75} />
              </span>
              <span>Code Compiler</span>
            </Link>

            <nav className="lp-nav-links" aria-label="Landing Navigation">
              <a href="#features" className="lp-nav-link">
                Features
              </a>
              <a href="#problems" className="lp-nav-link">
                Problems
              </a>
              <a href="#about" className="lp-nav-link">
                About
              </a>
            </nav>

            <div className="lp-nav-actions">
              {isAuthenticated ? (
                <>
                  <Link to="/problems" className="lp-btn lp-btn-ghost">
                    Problems
                  </Link>
                  <Link to="/workspace" className="lp-btn lp-btn-accent">
                    Open Workspace
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="lp-btn lp-btn-ghost">
                    Login
                  </Link>
                  <Link to="/signup" className="lp-btn lp-btn-accent">
                    Sign Up
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="lp-menu-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lp-mobile-drawer">
            <nav className="lp-mobile-links" aria-label="Mobile Navigation">
              <a
                href="#features"
                className="lp-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Features
              </a>
              <a
                href="#problems"
                className="lp-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Problems
              </a>
              <a
                href="#about"
                className="lp-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                About
              </a>
            </nav>

            <div className="lp-mobile-actions">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/problems"
                    className="lp-btn"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Problems
                  </Link>
                  <Link
                    to="/workspace"
                    className="lp-btn lp-btn-accent"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Open Workspace
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="lp-btn"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="lp-btn lp-btn-accent"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. HERO SECTION */}
        <section className="lp-hero">
          <div className="lp-container">
            <div className="lp-hero-grid">
              <div>
                <div className="lp-eyebrow lp-mono">
                  <span className="lp-eyebrow-marker" aria-hidden="true" />
                  <span>YOUR SPACE TO PRACTICE AND IMPROVE</span>
                </div>

                <h1 className="lp-hero-title">
                  Think. Code.{' '}
                  <span className="lp-hero-title-accent">Compile.</span>
                </h1>

                <p className="lp-hero-sub">
                  A focused coding platform to practice DSA, write solutions in multiple
                  languages, and sharpen your problem-solving skills.
                </p>

                <div className="lp-hero-ctas">
                  <Link to="/workspace" className="lp-btn lp-btn-accent lp-btn-lg">
                    <span>Start Coding</span>
                    <ArrowRight size={16} strokeWidth={2} />
                  </Link>
                  <Link to="/problems" className="lp-btn lp-btn-lg">
                    <span>Explore Problems</span>
                  </Link>
                </div>

                <div className="lp-hero-meta lp-mono">
                  <span className="lp-hero-meta-item">
                    <Code2 size={14} strokeWidth={1.75} />
                    <span>C · C++ · Java · Python · JS</span>
                  </span>
                  <span className="lp-hero-meta-item">
                    <CheckCircle2 size={14} strokeWidth={1.75} />
                    <span>Automated test evaluation</span>
                  </span>
                </div>
              </div>

              {/* Realistic understated Code Editor & Execution Panel Preview */}
              <div className="lp-editor-frame" aria-label="Code Editor Preview">
                <div className="lp-editor-topbar">
                  <div className="lp-editor-tabs" role="tablist" aria-label="Preview language">
                    {Object.entries(EDITOR_PREVIEWS).map(([key, item]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={activeLang === key}
                        className={`lp-editor-tab lp-mono${activeLang === key ? ' active' : ''}`}
                        onClick={() => setActiveLang(key)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <span className="lp-editor-badge lp-mono">{preview.file}</span>
                </div>

                <div className="lp-editor-code lp-mono" aria-label="Sample solution code">
                  {preview.lines.map((tokens, idx) => (
                    <div key={idx} className="lp-code-line">
                      <span className="lp-code-num" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>
                        {tokens.map((t, tIdx) => (
                          <span key={tIdx} className={t.cls}>
                            {t.text}
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="lp-editor-console">
                  <div className="lp-console-bar lp-mono">
                    <span className="lp-console-status">
                      <span className="lp-console-status-dot" aria-hidden="true" />
                      <span>Accepted</span>
                    </span>
                    <div className="lp-console-metrics">
                      <span>3 / 3 cases</span>
                      <span>{preview.runtime}</span>
                      <span>{preview.memory}</span>
                    </div>
                  </div>
                  <div className="lp-console-body lp-mono">
                    <div>
                      <span className="lp-console-cell-label">stdin</span>
                      <span className="lp-console-cell-val">nums = [2,7,11,15], target = 9</span>
                    </div>
                    <div>
                      <span className="lp-console-cell-label">stdout</span>
                      <span className="lp-console-cell-val">{preview.stdout}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. FEATURES SECTION */}
        <section id="features" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <div className="lp-eyebrow lp-mono">
                  <span className="lp-eyebrow-marker" aria-hidden="true" />
                  <span>PLATFORM CAPABILITIES</span>
                </div>
                <h2 className="lp-section-title">Everything needed to write, run, and verify.</h2>
                <p className="lp-section-desc">
                  Built around a clean problem-to-workspace loop without clutter or distractions.
                </p>
              </div>
            </div>

            <div className="lp-features-grid">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article key={feat.title} className="lp-feature-card">
                    <div className="lp-feature-icon" aria-hidden="true">
                      <Icon size={17} strokeWidth={1.75} />
                    </div>
                    <h3 className="lp-feature-title">{feat.title}</h3>
                    <p className="lp-feature-desc">{feat.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. HOW IT WORKS */}
        <section id="about" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <div className="lp-eyebrow lp-mono">
                  <span className="lp-eyebrow-marker" aria-hidden="true" />
                  <span>HOW IT WORKS</span>
                </div>
                <h2 className="lp-section-title">A straightforward workflow from prompt to verdict.</h2>
              </div>
            </div>

            <div className="lp-steps-grid">
              {STEPS.map((step) => (
                <article key={step.num} className="lp-step-card">
                  <span className="lp-step-num lp-mono">{step.num}</span>
                  <h3 className="lp-step-title">{step.title}</h3>
                  <p className="lp-step-desc">{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PROBLEM PRACTICE SECTION */}
        <section id="problems" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <div className="lp-eyebrow lp-mono">
                  <span className="lp-eyebrow-marker" aria-hidden="true" />
                  <span>CURATED PRACTICE</span>
                </div>
                <h2 className="lp-section-title">Structured problems across every difficulty.</h2>
                <p className="lp-section-desc">
                  Follow topic-by-topic progression or filter directly to the patterns you want to
                  strengthen.
                </p>
              </div>
              <Link to="/problems" className="lp-btn">
                <span>View Full Problem Set</span>
                <ChevronRight size={15} strokeWidth={1.75} />
              </Link>
            </div>

            <div className="lp-table-wrap">
              <table className="lp-table">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '80px' }}>#</th>
                    <th scope="col">Problem</th>
                    <th scope="col">Topic</th>
                    <th scope="col" style={{ width: '120px' }}>Difficulty</th>
                    <th scope="col" style={{ width: '110px', textAlign: 'right' }}>Workspace</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_PROBLEMS.map((prob) => (
                    <tr key={prob.order}>
                      <td className="lp-mono" style={{ color: 'var(--lp-text-dim)' }}>
                        #{prob.order}
                      </td>
                      <td className="lp-prob-title">{prob.title}</td>
                      <td className="lp-prob-topic">{prob.topic}</td>
                      <td>
                        <span className={getDiffClass(prob.difficulty)}>{prob.difficulty}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to="/problems" className="lp-row-link">
                          <span>Solve</span>
                          <ChevronRight size={14} strokeWidth={1.5} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 6. FINAL CTA */}
        <section className="lp-cta-section">
          <div className="lp-container">
            <div className="lp-cta-box">
              <div>
                <h2 className="lp-cta-title">Ready to write your next solution?</h2>
                <p className="lp-cta-sub">
                  Open the compiler workspace or create an account to start tracking your progress.
                </p>
              </div>
              <Link
                to={isAuthenticated ? '/problems' : '/signup'}
                className="lp-btn lp-btn-accent lp-btn-lg"
              >
                <span>Get Started</span>
                <ArrowRight size={16} strokeWidth={2} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. FOOTER */}
      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-inner">
            <div>
              <Link to="/" className="lp-brand">
                <span className="lp-brand-mark" aria-hidden="true">
                  <Terminal size={14} strokeWidth={1.75} />
                </span>
                <span>Code Compiler</span>
              </Link>
              <p className="lp-footer-copy">
                Think. Code. Compile. Built for focused DSA practice.
              </p>
            </div>

            <nav className="lp-footer-links" aria-label="Footer Navigation">
              <a href="#features">Features</a>
              <a href="#problems">Problems</a>
              <a href="#about">About</a>
              <Link to="/workspace">Workspace</Link>
              {!isAuthenticated ? (
                <>
                  <Link to="/login">Login</Link>
                  <Link to="/signup">Sign Up</Link>
                </>
              ) : (
                <Link to="/problems">Dashboard</Link>
              )}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
