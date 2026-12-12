import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
  Code2,
  Eye,
} from 'lucide-react';
import { submissionsApi, problemsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'accepted') return 'badge badge-accepted';
  if (s.includes('wrong') || s.includes('error') || s.includes('limit')) return 'badge badge-error';
  return 'badge';
}

export default function SubmissionsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(10);

  const [statusFilter, setStatusFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [problemMap, setProblemMap] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSub, setSelectedSub] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Resolve problem IDs to problem titles using the real Problems API
  useEffect(() => {
    let active = true;
    async function loadProblemNames() {
      try {
        const first = await problemsApi.getAll({ page: 1, limit: 100 });
        if (!active) return;
        const map = {};
        (first?.problems || []).forEach((p) => {
          map[String(p._id)] = p.title;
        });
        const pages = Number(first?.totalPages) || 1;
        if (pages > 1) {
          const rest = [];
          for (let p = 2; p <= pages; p++) {
            rest.push(problemsApi.getAll({ page: p, limit: 100 }));
          }
          const results = await Promise.all(rest);
          if (!active) return;
          results.forEach((r) => {
            (r?.problems || []).forEach((prob) => {
              map[String(prob._id)] = prob.title;
            });
          });
        }
        setProblemMap(map);
      } catch {
        // Fallback shows problemId if problem title map is unavailable
      }
    }
    loadProblemNames();
    return () => {
      active = false;
    };
  }, []);

  const fetchSubmissions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await submissionsApi.getHistory(
        {
          status: statusFilter,
          language: languageFilter,
          page,
          limit,
        },
        token
      );
      setSubmissions(Array.isArray(data?.submissions) ? data.submissions : []);
      setTotal(typeof data?.total === 'number' ? data.total : 0);
      setTotalPages(Math.max(1, Number(data?.totalPages) || 1));
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Failed to load submission history');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, languageFilter, page, limit, logout]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  useEffect(() => {
    if (!selectedSub) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setSelectedSub(null);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [selectedSub]);

  const handleInspectSubmission = async (id) => {
    setDetailLoading(true);
    try {
      const fullSub = await submissionsApi.getById(id, token);
      setSelectedSub(fullSub);
    } catch (err) {
      setError(err.message || 'Failed to fetch submission details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLoadIntoEditor = (sub) => {
    const targetPath = sub.problemId ? `/workspace/${sub.problemId}` : '/workspace';
    navigate(targetPath, { state: { loadedSubmission: sub } });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app)' }}>
      <Navbar />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Submission History</h1>
            <p className="page-subtitle">
              Inspect past verdicts, runtime, and reload any submitted code into the editor.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={fetchSubmissions}
            disabled={loading}
          >
            <RefreshCw size={14} strokeWidth={1.5} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="inline-error" role="alert">
            <AlertCircle size={15} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        <section className="panel">
          <div className="filter-toolbar">
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="Accepted">Accepted</option>
              <option value="Wrong Answer">Wrong Answer</option>
              <option value="Time Limit Exceeded">Time Limit Exceeded</option>
              <option value="Compilation Error">Compilation Error</option>
              <option value="Runtime Error">Runtime Error</option>
            </select>

            <select
              className="select"
              value={languageFilter}
              onChange={(e) => {
                setLanguageFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by language"
            >
              <option value="">All Languages</option>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
              <option value="c">C</option>
            </select>

            <select
              className="select"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>

            {(statusFilter || languageFilter) && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setStatusFilter('');
                  setLanguageFilter('');
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Problem</th>
                  <th>Status</th>
                  <th>Language</th>
                  <th>Runtime</th>
                  <th>Code Preview</th>
                  <th>Submitted</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={7}>
                        <div className="skeleton" style={{ height: '20px', width: '100%' }} />
                      </td>
                    </tr>
                  ))
                ) : submissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-muted)' }}>
                      No submissions found.
                    </td>
                  </tr>
                ) : (
                  submissions.map((sub) => (
                    <tr
                      key={sub._id}
                      className="clickable"
                      onClick={() => handleLoadIntoEditor(sub)}
                    >
                      <td style={{ fontWeight: 500 }}>
                        {problemMap[String(sub.problemId)] || `Problem ${sub.problemId}`}
                      </td>
                      <td>
                        <span className={getStatusClass(sub.status)}>{sub.status}</span>
                      </td>
                      <td>
                        <span className="badge mono">{sub.language}</span>
                      </td>
                      <td className="mono" style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                        {sub.executionTime || '—'}
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        <div
                          className="mono"
                          style={{
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {(sub.code || '').replace(/\s+/g, ' ').slice(0, 56)}
                        </div>
                      </td>
                      <td style={{ fontSize: '12.5px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDate(sub.createdAt)}
                      </td>
                      <td
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handleInspectSubmission(sub._id)}
                            disabled={detailLoading}
                            title="View full submission code"
                          >
                            <Eye size={13} strokeWidth={1.5} />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => handleLoadIntoEditor(sub)}
                            title="Load code into editor"
                          >
                            <Code2 size={13} strokeWidth={1.5} />
                            <span>Load</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span>
              Total: <strong className="mono" style={{ color: 'var(--text-primary)' }}>{total}</strong> submissions
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} strokeWidth={1.5} />
                <span>Previous</span>
              </button>
              <span className="mono" style={{ padding: '0 6px', fontSize: '12px' }}>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={14} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </section>
      </main>

      {selectedSub && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSub(null);
          }}
        >
          <div className="modal-box" role="dialog" aria-modal="true" aria-label="Submission Details">
            <div className="drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 600, fontSize: '14px' }}>
                  {problemMap[String(selectedSub.problemId)] || `Problem ${selectedSub.problemId}`}
                </span>
                <span className={getStatusClass(selectedSub.status)}>{selectedSub.status}</span>
                <span className="badge mono">{selectedSub.language}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                onClick={() => setSelectedSub(null)}
                aria-label="Close modal"
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            </div>

            <div className="pane-body">
              <pre className="output-block" style={{ marginBottom: 0, maxHeight: '420px', overflow: 'auto' }}>
                {selectedSub.code}
              </pre>
            </div>

            <div className="pagination-bar">
              <span className="mono" style={{ fontSize: '12px' }}>
                Runtime: {selectedSub.executionTime || '—'}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const sub = selectedSub;
                  setSelectedSub(null);
                  handleLoadIntoEditor(sub);
                }}
              >
                <Code2 size={13} strokeWidth={1.5} />
                <span>Load into Editor</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
