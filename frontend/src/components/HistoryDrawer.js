import { useState, useEffect, useCallback } from 'react';
import { X, Loader2, ArrowUpRight, RefreshCw } from 'lucide-react';
import { submissionsApi } from '../services/api';

function formatTimestamp(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusBadgeClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'accepted') return 'badge badge-accepted';
  if (s.includes('wrong') || s.includes('error') || s.includes('limit')) return 'badge badge-error';
  return 'badge';
}

export default function HistoryDrawer({
  isOpen,
  onClose,
  onLoadSubmission,
  problemId = '',
  token,
}) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [onlyCurrentProblem, setOnlyCurrentProblem] = useState(Boolean(problemId));

  useEffect(() => {
    setOnlyCurrentProblem(Boolean(problemId));
    setPage(1);
  }, [problemId]);

  const fetchHistory = useCallback(async () => {
    if (!isOpen || !token) return;
    setLoading(true);
    setError('');
    try {
      const data = await submissionsApi.getHistory(
        {
          problemId: onlyCurrentProblem && problemId ? problemId : '',
          page,
          limit: 10,
        },
        token
      );
      setSubmissions(Array.isArray(data?.submissions) ? data.submissions : []);
      setTotal(typeof data?.total === 'number' ? data.total : 0);
      setTotalPages(Math.max(1, Number(data?.totalPages) || 1));
    } catch (err) {
      setError(err.message || 'Failed to load submission history');
    } finally {
      setLoading(false);
    }
  }, [isOpen, token, onlyCurrentProblem, problemId, page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel" aria-label="Submission History">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: 600, fontSize: '14px' }}>Submission History</span>
            <span className="badge mono">{total}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={fetchHistory}
              disabled={loading}
              title="Refresh history"
            >
              <RefreshCw size={13} strokeWidth={1.5} className={loading ? 'spin' : ''} />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={onClose}
              aria-label="Close drawer"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {problemId && (
          <div
            style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12.5px',
              color: 'var(--text-muted)',
            }}
          >
            <span>Scope</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={`console-tab${onlyCurrentProblem ? ' active' : ''}`}
                onClick={() => {
                  setOnlyCurrentProblem(true);
                  setPage(1);
                }}
              >
                This Problem
              </button>
              <button
                type="button"
                className={`console-tab${!onlyCurrentProblem ? ' active' : ''}`}
                onClick={() => {
                  setOnlyCurrentProblem(false);
                  setPage(1);
                }}
              >
                All Submissions
              </button>
            </div>
          </div>
        )}

        <div className="drawer-body">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton" style={{ height: '92px', width: '100%' }} />
              ))}
            </div>
          ) : error ? (
            <div className="inline-error">{error}</div>
          ) : submissions.length === 0 ? (
            <div
              style={{
                padding: '40px 16px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '13px',
              }}
            >
              No submissions found. Submit code against problem test cases to record history.
            </div>
          ) : (
            submissions.map((sub) => (
              <div
                key={sub._id}
                className="history-row-card"
                onClick={() => {
                  onLoadSubmission(sub);
                  onClose();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLoadSubmission(sub);
                    onClose();
                  }
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className={getStatusBadgeClass(sub.status)}>{sub.status}</span>
                    <span className="badge mono">{sub.language}</span>
                    {sub.executionTime && (
                      <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {sub.executionTime}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    {formatTimestamp(sub.createdAt)}
                    <ArrowUpRight size={12} strokeWidth={1.5} />
                  </span>
                </div>

                <pre className="code-preview">
                  {(sub.code || '').split('\n').slice(0, 3).join('\n')}
                </pre>
              </div>
            ))
          )}
        </div>

        <div className="pagination-bar">
          <span>
            Page {page} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
