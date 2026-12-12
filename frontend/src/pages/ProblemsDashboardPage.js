import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  AlertCircle,
  Shuffle,
  ChevronsUpDown,
  RotateCcw,
  Layers,
  Table as TableIcon,
} from 'lucide-react';
import { problemsApi, submissionsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';

function sortProblemsBySheetOrder(list) {
  return [...list].sort((a, b) => {
    const orderA = Number.isFinite(a?.sheetOrder) ? a.sheetOrder : Number.MAX_SAFE_INTEGER;
    const orderB = Number.isFinite(b?.sheetOrder) ? b.sheetOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return String(a?.title || '').localeCompare(String(b?.title || ''));
  });
}

export default function ProblemsDashboardPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const manualStorageKey = `codetrack_manual_solved_${user?.id || 'default'}`;

  const [viewMode, setViewMode] = useState('sheet'); // 'sheet' | 'table'

  // Full sheet state (used for Sheet View & overall progress stats)
  const [allProblems, setAllProblems] = useState([]);
  const [sheetLoading, setSheetLoading] = useState(true);
  const [sheetError, setSheetError] = useState('');

  // Server-paginated state (used for Table View)
  const [tableProblems, setTableProblems] = useState([]);
  const [tableTotalProblems, setTableTotalProblems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(20);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');

  // Shared filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [completionMap, setCompletionMap] = useState({});
  const [manualSolved, setManualSolved] = useState(() => {
    try {
      const saved = localStorage.getItem(manualStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [expandedTopics, setExpandedTopics] = useState({});
  const [filterCollapsedTopics, setFilterCollapsedTopics] = useState({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(manualStorageKey);
      setManualSolved(saved ? JSON.parse(saved) : {});
    } catch {
      setManualSolved({});
    }
  }, [manualStorageKey]);

  const toggleManualSolved = (e, probId) => {
    e.stopPropagation();
    const key = String(probId);
    setManualSolved((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = true;
      }
      try {
        localStorage.setItem(manualStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setFilterCollapsedTopics({});
  }, [debouncedSearch, difficulty, topicFilter, statusFilter]);

  // Fetch all problems once for Striver A2Z topic grouping and overall stats
  const fetchAllProblems = useCallback(async () => {
    setSheetLoading(true);
    setSheetError('');
    try {
      const first = await problemsApi.getAll({ page: 1, limit: 100 });
      let combined = Array.isArray(first?.problems) ? first.problems : [];

      const pages = Math.max(1, Number(first?.totalPages) || 1);
      if (pages > 1) {
        const restCalls = [];
        for (let p = 2; p <= pages; p++) {
          restCalls.push(problemsApi.getAll({ page: p, limit: 100 }));
        }
        const restResults = await Promise.all(restCalls);
        restResults.forEach((res) => {
          if (Array.isArray(res?.problems)) {
            combined = combined.concat(res.problems);
          }
        });
      }

      setAllProblems(sortProblemsBySheetOrder(combined));
    } catch (err) {
      setSheetError(err.message || 'Failed to load problems');
      setAllProblems([]);
    } finally {
      setSheetLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllProblems();
  }, [fetchAllProblems]);

  // Fetch server-paginated problems when Table View is active
  const fetchTableProblems = useCallback(async () => {
    if (viewMode !== 'table') return;
    setTableLoading(true);
    setTableError('');
    try {
      const data = await problemsApi.getAll({
        page: currentPage,
        limit,
        difficulty,
        topic: topicFilter,
        search: debouncedSearch,
      });
      setTableProblems(Array.isArray(data?.problems) ? data.problems : []);
      setTableTotalProblems(Number(data?.totalProblems) || 0);
      setTotalPages(Math.max(1, Number(data?.totalPages) || 1));
    } catch (err) {
      setTableError(err.message || 'Failed to load problems');
      setTableProblems([]);
    } finally {
      setTableLoading(false);
    }
  }, [viewMode, currentPage, limit, difficulty, topicFilter, debouncedSearch]);

  useEffect(() => {
    fetchTableProblems();
  }, [fetchTableProblems]);

  // Load user submission completion map from GET /api/submission/history
  useEffect(() => {
    let active = true;

    async function loadCompletionStatus() {
      if (!token) return;
      try {
        const first = await submissionsApi.getHistory({ page: 1, limit: 100 }, token);
        if (!active) return;

        let allSubs = Array.isArray(first?.submissions) ? first.submissions : [];
        const pages = Number(first?.totalPages) || 1;

        if (pages > 1) {
          const rest = [];
          for (let p = 2; p <= pages; p++) {
            rest.push(submissionsApi.getHistory({ page: p, limit: 100 }, token));
          }
          const restRes = await Promise.all(rest);
          if (!active) return;
          restRes.forEach((r) => {
            if (Array.isArray(r?.submissions)) {
              allSubs = allSubs.concat(r.submissions);
            }
          });
        }

        const statusMap = {};
        allSubs.forEach((sub) => {
          const pid = String(sub.problemId || '');
          if (!pid) return;
          if (sub.status === 'Accepted') {
            statusMap[pid] = 'Solved';
          } else if (!statusMap[pid]) {
            statusMap[pid] = 'Attempted';
          }
        });

        setCompletionMap(statusMap);
      } catch {
        // Leave completion status empty if history request fails
      }
    }

    loadCompletionStatus();
    return () => {
      active = false;
    };
  }, [token]);

  const isProblemSolved = useCallback(
    (probId) => {
      const pid = String(probId);
      return completionMap[pid] === 'Solved' || Boolean(manualSolved[pid]);
    },
    [completionMap, manualSolved]
  );

  const overallStats = useMemo(() => {
    const byDifficulty = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 },
    };

    let solved = 0;
    allProblems.forEach((prob) => {
      const done = isProblemSolved(prob._id);
      if (done) solved++;
      if (byDifficulty[prob.difficulty]) {
        byDifficulty[prob.difficulty].total++;
        if (done) byDifficulty[prob.difficulty].solved++;
      }
    });

    const total = allProblems.length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

    return { total, solved, pct, byDifficulty };
  }, [allProblems, isProblemSolved]);

  // Group all problems by primary topic preserving Striver A2Z sheet order
  const topicGroups = useMemo(() => {
    const groupMap = new Map();

    allProblems.forEach((prob) => {
      const primaryTopic = prob.topics?.[0] || 'Other Topics';
      if (!groupMap.has(primaryTopic)) {
        groupMap.set(primaryTopic, {
          topic: primaryTopic,
          minOrder: Number.isFinite(prob.sheetOrder) ? prob.sheetOrder : Number.MAX_SAFE_INTEGER,
          problems: [],
        });
      }
      const entry = groupMap.get(primaryTopic);
      if (Number.isFinite(prob.sheetOrder) && prob.sheetOrder < entry.minOrder) {
        entry.minOrder = prob.sheetOrder;
      }
      entry.problems.push(prob);
    });

    return Array.from(groupMap.values()).sort((a, b) => {
      if (a.minOrder !== b.minOrder) return a.minOrder - b.minOrder;
      return a.topic.localeCompare(b.topic);
    });
  }, [allProblems]);

  const topicsList = useMemo(() => topicGroups.map((g) => g.topic), [topicGroups]);

  const hasActiveFilter = Boolean(debouncedSearch || difficulty || topicFilter || statusFilter);

  const filteredGroups = useMemo(() => {
    const query = debouncedSearch.toLowerCase();

    return topicGroups
      .filter((group) => !topicFilter || group.topic === topicFilter)
      .map((group) => {
        const topicMatchesQuery = query && group.topic.toLowerCase().includes(query);

        const matchingProblems = group.problems.filter((prob) => {
          if (difficulty && prob.difficulty !== difficulty) return false;

          const done = isProblemSolved(prob._id);
          if (statusFilter === 'Solved' && !done) return false;
          if (statusFilter === 'Unsolved' && done) return false;

          if (query && !topicMatchesQuery) {
            const titleMatch = String(prob.title || '').toLowerCase().includes(query);
            if (!titleMatch) return false;
          }

          return true;
        });

        const totalInTopic = group.problems.length;
        const totalSolvedInTopic = group.problems.reduce(
          (acc, prob) => acc + (isProblemSolved(prob._id) ? 1 : 0),
          0
        );
        const filteredSolvedCount = matchingProblems.reduce(
          (acc, prob) => acc + (isProblemSolved(prob._id) ? 1 : 0),
          0
        );

        return {
          topic: group.topic,
          problems: matchingProblems,
          totalInTopic,
          totalSolvedInTopic,
          filteredSolvedCount,
        };
      })
      .filter((group) => group.problems.length > 0);
  }, [topicGroups, debouncedSearch, difficulty, topicFilter, statusFilter, isProblemSolved]);

  const filteredProblemsFlat = useMemo(
    () => filteredGroups.flatMap((g) => g.problems),
    [filteredGroups]
  );

  const displayedTableProblems = useMemo(() => {
    if (!statusFilter) return tableProblems;
    return tableProblems.filter((prob) => {
      const done = isProblemSolved(prob._id);
      return statusFilter === 'Solved' ? done : !done;
    });
  }, [tableProblems, statusFilter, isProblemSolved]);

  const isTopicOpen = useCallback(
    (topicName) => {
      if (hasActiveFilter) {
        return !filterCollapsedTopics[topicName];
      }
      return Boolean(expandedTopics[topicName]);
    },
    [hasActiveFilter, expandedTopics, filterCollapsedTopics]
  );

  const toggleTopic = (topicName) => {
    if (hasActiveFilter) {
      setFilterCollapsedTopics((prev) => ({
        ...prev,
        [topicName]: !prev[topicName],
      }));
    } else {
      setExpandedTopics((prev) => ({
        ...prev,
        [topicName]: !prev[topicName],
      }));
    }
  };

  const allExpanded =
    filteredGroups.length > 0 && filteredGroups.every((g) => isTopicOpen(g.topic));

  const toggleExpandAll = () => {
    if (hasActiveFilter) {
      if (allExpanded) {
        const next = {};
        filteredGroups.forEach((g) => {
          next[g.topic] = true;
        });
        setFilterCollapsedTopics(next);
      } else {
        setFilterCollapsedTopics({});
      }
      return;
    }

    if (allExpanded) {
      setExpandedTopics({});
    } else {
      const next = {};
      filteredGroups.forEach((g) => {
        next[g.topic] = true;
      });
      setExpandedTopics(next);
    }
  };

  const handlePickRandom = () => {
    if (filteredProblemsFlat.length === 0) return;
    const unsolvedPool = filteredProblemsFlat.filter((p) => !isProblemSolved(p._id));
    const pool = unsolvedPool.length > 0 ? unsolvedPool : filteredProblemsFlat;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen?._id) {
      navigate(`/workspace/${chosen._id}`);
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDifficulty('');
    setTopicFilter('');
    setStatusFilter('');
    setCurrentPage(1);
  };

  const getDifficultyClass = (diff) => {
    if (diff === 'Easy') return 'badge badge-easy';
    if (diff === 'Medium') return 'badge badge-medium';
    if (diff === 'Hard') return 'badge badge-hard';
    return 'badge';
  };

  const activeError = viewMode === 'table' ? tableError : sheetError;
  const retryActiveView = viewMode === 'table' ? fetchTableProblems : fetchAllProblems;

  const renderProblemRow = (prob, fallbackIndex, showTopicColumn = false) => {
    const pid = String(prob._id);
    const backendStatus = completionMap[pid] || '';
    const isBackendSolved = backendStatus === 'Solved';
    const isManualMarked = Boolean(manualSolved[pid]);
    const isChecked = isBackendSolved || isManualMarked;
    const isAttempted = !isChecked && backendStatus === 'Attempted';
    const orderNumber = prob.sheetOrder ?? fallbackIndex;

    return (
      <tr
        key={prob._id}
        className="clickable"
        onClick={() => navigate(`/workspace/${prob._id}`)}
      >
        <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`check-toggle${isChecked ? ' checked' : isAttempted ? ' attempted' : ''}`}
            onClick={(e) => {
              if (!isBackendSolved) toggleManualSolved(e, pid);
            }}
            aria-label={
              isChecked
                ? `Mark ${prob.title} as incomplete`
                : `Mark ${prob.title} as completed`
            }
            aria-pressed={isChecked}
            title={
              isBackendSolved
                ? 'Solved via accepted submission'
                : isManualMarked
                  ? 'Marked done (click to unmark)'
                  : isAttempted
                    ? 'Attempted — click to mark done'
                    : 'Click to mark done'
            }
            style={{ cursor: isBackendSolved ? 'default' : 'pointer' }}
          >
            <Check size={13} strokeWidth={2} />
          </button>
        </td>
        <td className="mono" style={{ color: 'var(--text-dim)', fontSize: '12.5px' }}>
          #{orderNumber}
        </td>
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
              {prob.title}
            </span>
            {prob.leetcodeUrl && (
              <a
                href={prob.leetcodeUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Open ${prob.title} external problem link`}
                title="Open external problem link"
                style={{ color: 'var(--text-dim)', display: 'inline-flex' }}
              >
                <ExternalLink size={13} strokeWidth={1.5} />
              </a>
            )}
          </div>
        </td>
        <td>
          <span className={getDifficultyClass(prob.difficulty)}>
            {prob.difficulty}
          </span>
        </td>
        {showTopicColumn && (
          <td>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {(prob.topics || []).map((t) => (
                <span key={t} className="badge">
                  {t}
                </span>
              ))}
            </div>
          </td>
        )}
        <td style={{ textAlign: 'right' }}>
          <Link
            to={`/workspace/${prob._id}`}
            className="btn btn-sm"
            aria-label={`Solve ${prob.title}`}
            onClick={(e) => e.stopPropagation()}
          >
            Solve
          </Link>
        </td>
      </tr>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app)' }}>
      <Navbar />

      <main className="page-container">
        <section className="sheet-hero" aria-label="Sheet Overview">
          <div className="sheet-hero-info">
            <div>
              <div className="sheet-eyebrow">
                <span>DSA Sheet</span>
                <span aria-hidden="true">·</span>
                <span>{topicGroups.length || 18} Topics</span>
              </div>
              <h1 className="page-title">Striver&apos;s A2Z DSA Sheet</h1>
              <p className="page-subtitle">
                Learn data structures and algorithms in a clear sequence, from programming
                foundations to advanced problems. Track your progress and solve in the workspace.
              </p>
            </div>

            <div className="sheet-hero-actions">
              <Link to="/workspace" className="btn btn-primary">
                <Code2 size={14} strokeWidth={1.5} />
                <span>Open Blank Workspace</span>
              </Link>
              <button
                type="button"
                className="btn"
                onClick={handlePickRandom}
                disabled={sheetLoading || filteredProblemsFlat.length === 0}
              >
                <Shuffle size={14} strokeWidth={1.5} />
                <span>Pick Random Problem</span>
              </button>
            </div>
          </div>

          <div className="sheet-progress-card">
            <div className="sheet-progress-top">
              <span className="sheet-progress-label">Overall Progress</span>
              <span className="badge mono">{sheetLoading ? '—' : `${overallStats.pct}%`}</span>
            </div>

            <div className="sheet-progress-main">
              <div className="sheet-progress-fraction mono">
                <span className="sheet-progress-solved">
                  {sheetLoading ? '—' : overallStats.solved}
                </span>
                <span className="sheet-progress-total">
                  / {sheetLoading ? '—' : overallStats.total}
                </span>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div
                  className={`progress-fill${overallStats.total > 0 && overallStats.solved === overallStats.total ? ' complete' : ''}`}
                  style={{ width: `${overallStats.pct}%` }}
                />
              </div>
            </div>

            <div className="difficulty-progress-grid">
              {(['Easy', 'Medium', 'Hard']).map((level) => {
                const stat = overallStats.byDifficulty[level];
                const levelPct = stat.total > 0 ? Math.round((stat.solved / stat.total) * 100) : 0;
                return (
                  <div key={level} className="difficulty-progress-item">
                    <div className="difficulty-progress-meta">
                      <span className="difficulty-progress-name">{level}</span>
                      <span className="difficulty-progress-nums mono">
                        {sheetLoading ? '—' : stat.solved}
                        <span> / {sheetLoading ? '—' : stat.total}</span>
                      </span>
                    </div>
                    <div className="progress-track-sm" aria-hidden="true">
                      <div
                        className={`progress-fill ${level.toLowerCase()}`}
                        style={{ width: `${levelPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {activeError && (
          <div className="inline-error" role="alert">
            <AlertCircle size={15} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span style={{ flex: 1 }}>{activeError}</span>
            <button type="button" className="btn btn-sm" onClick={retryActiveView}>
              Retry
            </button>
          </div>
        )}

        <div className="sheet-toolbar">
          <div className="sheet-toolbar-left">
            <div className="search-wrap" style={{ maxWidth: '300px' }}>
              <Search size={14} strokeWidth={1.5} />
              <input
                type="text"
                className="input"
                placeholder="Search problems or topics..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search problems or topics"
              />
            </div>

            <select
              className="select"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by difficulty"
            >
              <option value="">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              className="select"
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by topic"
              style={{ maxWidth: '210px' }}
            >
              <option value="">All Topics</option>
              {topicsList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by completion status"
            >
              <option value="">All Status</option>
              <option value="Unsolved">Unsolved</option>
              <option value="Solved">Solved</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
              >
                <RotateCcw size={13} strokeWidth={1.5} />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="sheet-toolbar-right">
            {viewMode === 'sheet' && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={toggleExpandAll}
                disabled={sheetLoading || filteredGroups.length === 0}
                aria-expanded={allExpanded}
              >
                <ChevronsUpDown size={14} strokeWidth={1.5} />
                <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
              </button>
            )}

            <div className="view-switch" role="group" aria-label="Problem list layout">
              <button
                type="button"
                className={`view-switch-btn${viewMode === 'sheet' ? ' active' : ''}`}
                onClick={() => setViewMode('sheet')}
                aria-pressed={viewMode === 'sheet'}
              >
                <Layers size={13} strokeWidth={1.5} />
                <span>Sheet</span>
              </button>
              <button
                type="button"
                className={`view-switch-btn${viewMode === 'table' ? ' active' : ''}`}
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
              >
                <TableIcon size={13} strokeWidth={1.5} />
                <span>Table</span>
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'sheet' ? (
          <section className="topic-accordion-list" aria-label="DSA Topics">
            {sheetLoading ? (
              Array.from({ length: 8 }, (_, idx) => (
                <div key={idx} className="topic-skeleton-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                    <div className="skeleton" style={{ width: '16px', height: '16px' }} />
                    <div
                      className="skeleton"
                      style={{ width: `${32 + (idx % 3) * 14}%`, height: '18px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div className="skeleton" style={{ width: '140px', height: '6px' }} />
                    <div className="skeleton" style={{ width: '48px', height: '14px' }} />
                  </div>
                </div>
              ))
            ) : filteredGroups.length === 0 ? (
              <div className="sheet-empty-state">
                <span>No problems match the selected filters.</span>
                {hasActiveFilter && (
                  <button type="button" className="btn btn-sm" onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              filteredGroups.map((group) => {
                const open = isTopicOpen(group.topic);
                const displayedSolved = hasActiveFilter
                  ? group.filteredSolvedCount
                  : group.totalSolvedInTopic;
                const displayedTotal = group.problems.length;
                const topicPct =
                  displayedTotal > 0 ? Math.round((displayedSolved / displayedTotal) * 100) : 0;
                const isTopicComplete = displayedTotal > 0 && displayedSolved === displayedTotal;

                return (
                  <details key={group.topic} className="topic-accordion" open={open}>
                    <summary
                      className="topic-accordion-summary"
                      onClick={(e) => {
                        e.preventDefault();
                        toggleTopic(group.topic);
                      }}
                    >
                      <span className="topic-summary-left">
                        <ChevronRight
                          size={16}
                          strokeWidth={1.75}
                          className="topic-chevron"
                          aria-hidden="true"
                        />
                        <span className="topic-title">{group.topic}</span>
                        {hasActiveFilter && group.problems.length < group.totalInTopic && (
                          <span className="topic-match-pill mono">
                            {group.problems.length} / {group.totalInTopic} shown
                          </span>
                        )}
                      </span>

                      <span className="topic-summary-right">
                        <span className="topic-progress-track" aria-hidden="true">
                          <span
                            className={`progress-fill${isTopicComplete ? ' complete' : ''}`}
                            style={{ display: 'block', width: `${topicPct}%` }}
                          />
                        </span>
                        <span
                          className={`topic-progress-count mono${isTopicComplete ? ' complete' : ''}`}
                        >
                          {displayedSolved} / {displayedTotal}
                        </span>
                      </span>
                    </summary>

                    <div className="topic-accordion-body">
                      <div className="data-table-wrap">
                        <table className="data-table topic-table">
                          <thead>
                            <tr>
                              <th scope="col" style={{ width: '62px', textAlign: 'center' }}>
                                Status
                              </th>
                              <th scope="col" style={{ width: '68px' }}>
                                #
                              </th>
                              <th scope="col">Problem</th>
                              <th scope="col" style={{ width: '110px' }}>
                                Difficulty
                              </th>
                              <th scope="col" style={{ width: '100px', textAlign: 'right' }}>
                                Practice
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.problems.map((prob, idx) =>
                              renderProblemRow(prob, idx + 1, false)
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </details>
                );
              })
            )}
          </section>
        ) : (
          <section className="panel" aria-label="Paginated Problems Table">
            <div className="filter-toolbar" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Server-side Striver A2Z ordering
              </span>
              <select
                className="select"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Problems per page"
              >
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '62px', textAlign: 'center' }}>
                      Status
                    </th>
                    <th scope="col" style={{ width: '68px' }}>
                      #
                    </th>
                    <th scope="col">Problem</th>
                    <th scope="col" style={{ width: '110px' }}>
                      Difficulty
                    </th>
                    <th scope="col">Topic</th>
                    <th scope="col" style={{ width: '100px', textAlign: 'right' }}>
                      Practice
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableLoading ? (
                    Array.from({ length: 8 }, (_, idx) => (
                      <tr key={idx}>
                        <td><div className="skeleton" style={{ height: '20px', width: '20px', margin: '0 auto' }} /></td>
                        <td><div className="skeleton" style={{ height: '16px', width: '32px' }} /></td>
                        <td><div className="skeleton" style={{ height: '16px', width: '60%' }} /></td>
                        <td><div className="skeleton" style={{ height: '20px', width: '58px' }} /></td>
                        <td><div className="skeleton" style={{ height: '20px', width: '120px' }} /></td>
                        <td><div className="skeleton" style={{ height: '24px', width: '64px', marginLeft: 'auto' }} /></td>
                      </tr>
                    ))
                  ) : displayedTableProblems.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-muted)' }}>
                        No problems match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    displayedTableProblems.map((prob, idx) =>
                      renderProblemRow(prob, (currentPage - 1) * limit + idx + 1, true)
                    )
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span>
                Showing{' '}
                <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                  {displayedTableProblems.length}
                </strong>{' '}
                of{' '}
                <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                  {tableTotalProblems}
                </strong>{' '}
                problems
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage <= 1 || tableLoading}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} strokeWidth={1.5} />
                  <span>Previous</span>
                </button>
                <span className="mono" style={{ padding: '0 6px', fontSize: '12px' }}>
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage >= totalPages || tableLoading}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight size={14} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
