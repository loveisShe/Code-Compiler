import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AuthModal({ isOpen, initialMode = 'login', onClose, promptMessage = '' }) {
  const [mode, setMode] = useState(initialMode) // 'login' | 'signup' | 'forgot' | 'reset'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const { login, signup, forgotPassword, resetPassword } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Sync mode when prop changes
  useEffect(() => {
    setMode(initialMode)
    setError('')
    setInfo('')
  }, [initialMode, isOpen])

  // Close on Escape key
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && isOpen) onClose()
  }, [isOpen, onClose])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setInfo('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const result = await login(email, password)
        if (!result.success) {
          setError(result.message)
          setLoading(false)
          return
        }
      } else if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please provide your full name')
          setLoading(false)
          return
        }
        const result = await signup(name, email, password)
        if (!result.success) {
          setError(result.message)
          setLoading(false)
          return
        }
      } else if (mode === 'forgot') {
        const result = await forgotPassword(email)
        setLoading(false)
        if (!result.success) {
          setError(result.message)
          return
        }
        setResetToken(result.resetToken || '')
        setInfo('Reset token generated! Enter your new password below.')
        setMode('reset')
        return
      } else if (mode === 'reset') {
        const result = await resetPassword(resetToken, newPassword)
        setLoading(false)
        if (!result.success) {
          setError(result.message)
          return
        }
        setInfo('Password updated! You can now sign in with your new password.')
        setPassword('')
        setNewPassword('')
        setMode('login')
        return
      }

      setLoading(false)
      onClose()

      // Redirect to the originally intended path or /dashboard
      const from = location.state?.from?.pathname || '/dashboard'
      navigate(from, { replace: true })
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
      setLoading(false)
    }
  }

  const overlayClass = `modal-overlay${isOpen ? ' active' : ''}`

  const titleMap = {
    login: 'Welcome back',
    signup: 'Create an account',
    forgot: 'Reset password',
    reset: 'Set new password',
  }

  const subtitleMap = {
    login: promptMessage || 'Sign in to access your dashboard, code compiler, and progress.',
    signup: promptMessage || 'Register to start tracking your DSA journey and solve challenges.',
    forgot: 'Enter your registered email to generate a password reset token.',
    reset: 'Verify the reset token and choose a new password.',
  }

  return (
    <div
      className={overlayClass}
      aria-hidden={!isOpen}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          &times;
        </button>

        <div className="modal-tabs">
          <button
            type="button"
            className={`tab-btn${mode === 'login' || mode === 'forgot' || mode === 'reset' ? ' active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn${mode === 'signup' ? ' active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Create Account
          </button>
        </div>

        <h3 className="modal-title" id="modalTitle">
          {titleMap[mode]}
        </h3>
        <p className="modal-subtitle">
          {subtitleMap[mode]}
        </p>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#f87171',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px',
            lineHeight: 1.4
          }}>
            ⚠️ {error}
          </div>
        )}

        {info && (
          <div style={{
            background: 'rgba(34, 197, 94, 0.12)',
            border: '1px solid rgba(34, 197, 94, 0.35)',
            color: '#4ade80',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px',
            lineHeight: 1.4
          }}>
            ✓ {info}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="form-group">
              <label htmlFor="userName">Full Name</label>
              <input
                type="text"
                id="userName"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Alex Sharma"
                required
              />
            </div>
          )}

          {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
            <div className="form-group">
              <label htmlFor="userEmail">Email Address</label>
              <input
                type="email"
                id="userEmail"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="name@example.com"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="userPassword">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#fb923c',
                      fontSize: '12px',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                id="userPassword"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="At least 6 characters"
              />
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div className="form-group">
                <label htmlFor="resetTokenInput">Reset Token</label>
                <input
                  type="text"
                  id="resetTokenInput"
                  value={resetToken}
                  onChange={e => setResetToken(e.target.value)}
                  required
                  placeholder="Paste reset token"
                />
              </div>
              <div className="form-group">
                <label htmlFor="newPasswordInput">New Password</label>
                <input
                  type="password"
                  id="newPasswordInput"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                />
              </div>
            </>
          )}

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading
              ? 'Verifying with server...'
              : mode === 'login'
                ? 'Sign In →'
                : mode === 'signup'
                  ? 'Create Account →'
                  : mode === 'forgot'
                    ? 'Generate Reset Token →'
                    : 'Update Password →'}
          </button>

          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#a1a1aa',
                fontSize: '12.5px',
                cursor: 'pointer',
                marginTop: '4px',
              }}
            >
              ← Back to Sign In
            </button>
          )}
        </form>

        <p className="modal-footer-note">
          By continuing, you agree to CodeTrack's Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  )
}
