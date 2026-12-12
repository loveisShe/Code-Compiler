import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchUserSubmissions, calculateCurrentStreak } from '../utils/api'
import Sidebar from '../components/Sidebar'
import './DashboardPage.css'

function DifficultyBar({ label, solved, total }) {
  const [width, setWidth] = useState(0)
  const percentage = total > 0 ? Math.min(Math.round((solved / total) * 100), 100) : 0

  useEffect(() => {
    const timer = setTimeout(() => setWidth(percentage), 60)
    return () => clearTimeout(timer)
  }, [percentage])

  return (
    <div className="diff-row">
      <div className="diff-header">
        <span className={`diff-label-${label.toLowerCase()}`}>{label}</span>
        <span className="diff-count">{solved} / {total} solved</span>
      </div>
      <div
        className="diff-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        aria-label={`${label} difficulty progress: ${solved} of ${total}`}
      >
        <div
          className={`diff-fill diff-fill-${label.toLowerCase()}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}

function formatDate(dateStr) {
  if (!dateStr) return 'Recent'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function DashboardPage() {
  const { user: authUser, token, logout } = useAuth()
  const [data, setData] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [lastSynced, setLastSynced] = useState(null)

  const loadDashboard = useCallback(async (showSpinner = false) => {
    if (showSpinner) setSyncing(true)
    try {
      const qRes = await fetch('/data/questions.json').catch(() => null)
      const questions = qRes && qRes.ok ? await qRes.json() : []

      const diffTotal = { Easy: 0, Medium: 0, Hard: 0 }
      if (Array.isArray(questions) && questions.length > 0) {
        questions.forEach(q => {
          const d = q.difficulty ? q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1).toLowerCase() : 'Easy'
          if (diffTotal[d] !== undefined) diffTotal[d]++
        })
      }

      const subResult = await fetchUserSubmissions(token, questions)

      if (subResult.status === 401) {
        logout()
        return
      }

      if (!subResult.ok) {
        setSyncError('Could not fetch live submissions from backend (make sure server on port 5001 is running).')
        setData(prev => prev || {
          totalSolved: 0,
          totalSubs: 0,
          acceptRate: 0,
          streak: 0,
          diffSolved: { Easy: 0, Medium: 0, Hard: 0 },
          diffTotal,
          recentSubmissions: [],
        })
        return
      }

      setSyncError('')
      const submissions = subResult.submissions
      const accepted = submissions.filter(s => String(s.status).trim().toLowerCase() === 'accepted')
      const solvedKeys = new Set(accepted.map(s => String(s.problemId || s.problem)))

      const totalSubs = subResult.total ?? submissions.length
      const totalSolved = solvedKeys.size
      const acceptRate = submissions.length > 0 ? Math.round((accepted.length / submissions.length) * 100) : 0
      const streak = calculateCurrentStreak(submissions)

      const diffSolved = { Easy: 0, Medium: 0, Hard: 0 }
      const seen = new Set()
      accepted.forEach(sub => {
        const key = String(sub.problemId || sub.problem)
        if (!seen.has(key)) {
          seen.add(key)
          const d = sub.difficulty
            ? sub.difficulty.charAt(0).toUpperCase() + sub.difficulty.slice(1).toLowerCase()
            : 'Easy'
          if (diffSolved[d] !== undefined) diffSolved[d]++
        }
      })

      setData({
        totalSolved,
        totalSubs,
        acceptRate,
        streak,
        diffSolved,
        diffTotal,
        recentSubmissions: submissions.slice(0, 5),
      })
      setLastSynced(new Date())
    } catch (err) {
      setSyncError('Could not connect to backend server.')
      setData(prev => prev || {
        totalSolved: 0,
        totalSubs: 0,
        acceptRate: 0,
        streak: 0,
        diffSolved: { Easy: 0, Medium: 0, Hard: 0 },
        diffTotal: { Easy: 0, Medium: 0, Hard: 0 },
        recentSubmissions: [],
      })
    } finally {
      setSyncing(false)
    }
  }, [token, logout])

  useEffect(() => {
    loadDashboard(true)

    // Real-time refresh when tab regains focus or every 15s while active
    const handleFocus = () => loadDashboard(false)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadDashboard(false)
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadDashboard(false)
    }, 15000)

    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
      clearInterval(interval)
    }
  }, [loadDashboard])

  if (!data) {
    return (
      <div className="app-layout">
        <Sidebar />
        <div className="main-content-area" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Loading live dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content-area">
        <main className="dashboard-container">
          {/* Header */}
          <header className="dashboard-page-header dashboard-header-row">
            <div>
              <p className="journey-eyebrow">YOUR CODING JOURNEY</p>
              <h1 className="journey-title">Welcome back, {authUser?.name || 'Developer'}! 👋</h1>
              <p className="journey-subtitle">Keep solving. Keep growing.</p>
            </div>

            <div className="live-sync-bar">
              <span className={`live-pill${syncError ? ' offline' : ''}`}>
                <span className="live-dot" />
                {syncError
                  ? 'Offline'
                  : lastSynced
                    ? `Live • ${lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                    : 'Live'}
              </span>
              <button
                type="button"
                className="btn-refresh"
                onClick={() => loadDashboard(true)}
                disabled={syncing}
              >
                {syncing ? 'Syncing...' : '↻ Refresh'}
              </button>
            </div>
          </header>

          {syncError && (
            <div className="sync-error-banner" role="alert">
              <span>⚠️ {syncError}</span>
              <button type="button" className="btn-retry-inline" onClick={() => loadDashboard(true)}>
                Retry
              </button>
            </div>
          )}

          {/* Stats Card */}
          <section className="journey-card" aria-label="User Coding Journey">
            <div className="stats-grid-2x2">
              {/* Problems Solved */}
              <article className="stat-item-box">
                <div className="stat-top-row">
                  <span className="stat-icon-wrapper icon-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                  </span>
                  <span className="stat-title">Problems Solved</span>
                </div>
                <span className="stat-number">{data.totalSolved}</span>
              </article>

              {/* Submissions */}
              <article className="stat-item-box">
                <div className="stat-top-row">
                  <span className="stat-icon-wrapper icon-code-tag" aria-hidden="true">&lt;/&gt;</span>
                  <span className="stat-title">Submissions</span>
                </div>
                <span className="stat-number">{data.totalSubs}</span>
              </article>

              {/* Acceptance Rate */}
              <article className="stat-item-box">
                <div className="stat-top-row">
                  <span className="stat-icon-wrapper icon-trend" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </span>
                  <span className="stat-title">Acceptance Rate</span>
                </div>
                <span className="stat-number">{data.acceptRate}%</span>
              </article>

              {/* Streak */}
              <article className="stat-item-box">
                <div className="stat-top-row">
                  <span className="stat-icon-wrapper icon-streak" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 23c-4.97 0-9-3.8-9-8.5 0-3.3 2.1-6.1 3.5-7.5.3-.3.8-.1.8.3.1 1.7 1.1 3.2 2.7 3.7.4.1.8-.2.8-.6 0-2.3 1.3-4.5 3-5.8.3-.2.8 0 .8.4.1 2.3 1.7 4.3 3.9 4.8.4.1.8-.2.8-.6 0-1.1.4-2.1 1-2.9.2-.3.7-.2.8.2 1.1 2.3 1.7 4.9 1.7 6.5 0 4.7-4.03 8.5-9 8.5z" />
                    </svg>
                  </span>
                  <span className="stat-title">Current Streak</span>
                </div>
                <span className="stat-number">{data.streak} {data.streak === 1 ? 'day' : 'days'}</span>
              </article>
            </div>

            {/* Difficulty Progress */}
            <div className="difficulty-card-box">
              <h2 className="difficulty-card-heading">Difficulty Progress</h2>
              <div className="difficulty-bars-container">
                {['Easy', 'Medium', 'Hard'].map(diff => (
                  <DifficultyBar
                    key={diff}
                    label={diff}
                    solved={data.diffSolved[diff]}
                    total={data.diffTotal[diff]}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="quick-actions-strip" aria-label="Quick Actions">
            <Link to="/problems" className="action-card-btn">
              <span className="action-btn-icon">⚡ Browse All Problems</span>
              <span className="action-arrow">→</span>
            </Link>
            <Link to="/problems" className="action-card-btn">
              <span className="action-btn-icon">💻 Practice Challenges</span>
              <span className="action-arrow">→</span>
            </Link>
            <Link to="/history" className="action-card-btn">
              <span className="action-btn-icon">📊 Detailed Analytics &amp; Charts</span>
              <span className="action-arrow">→</span>
            </Link>
          </section>

          {/* Recent Submissions (Live from MongoDB) */}
          <section className="submissions-section-card" aria-label="Recent Submissions">
            <div className="section-head-row">
              <div>
                <h2 className="section-title">Recent Submissions</h2>
                <p className="section-subtitle">Your latest problem-solving activity synced from database.</p>
              </div>
              <Link to="/history" className="view-all-link">View All →</Link>
            </div>

            <div className="table-responsive">
              <table className="submissions-table">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Topic</th>
                    <th>Difficulty</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Time</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentSubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-state">
                        No submissions yet. Solve a problem to see real-time stats here!
                      </td>
                    </tr>
                  ) : (
                    data.recentSubmissions.map((sub, idx) => {
                      const diffLower = (sub.difficulty || 'Easy').toLowerCase()
                      const isAccepted = String(sub.status).trim().toLowerCase() === 'accepted'
                      return (
                        <tr key={sub.id || idx}>
                          <td>
                            <Link to={`/problems/${sub.problemId || 1}`} className="problem-link">
                              {sub.problem}
                            </Link>
                          </td>
                          <td><span style={{ color: '#94a3b8', fontSize: '13px' }}>{sub.topic}</span></td>
                          <td><span className={`badge-diff badge-${diffLower}`}>{sub.difficulty}</span></td>
                          <td><span className="lang-tag">{sub.language}</span></td>
                          <td>
                            <span className={`badge-status ${isAccepted ? 'status-accepted' : 'status-wrong'}`}>
                              {isAccepted ? '✓ Accepted' : `✕ ${sub.status}`}
                            </span>
                          </td>
                          <td><span style={{ color: '#94a3b8', fontSize: '12.5px' }}>{sub.executionTime || '—'}</span></td>
                          <td><span style={{ color: '#64748b', fontSize: '12.5px' }}>{formatDate(sub.date)}</span></td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
