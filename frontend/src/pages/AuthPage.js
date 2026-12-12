import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Terminal, Sun, Moon, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const { isAuthenticated, login, signup, forgotPassword, resetPassword } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/problems';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfo('');
    setShowPassword(false);
  };

  const validate = () => {
    if (mode === 'signup' && name.trim().length < 2) {
      return 'Name must be at least 2 characters.';
    }
    if (
      (mode === 'login' || mode === 'signup' || mode === 'forgot') &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return 'Enter a valid email address.';
    }
    if ((mode === 'login' || mode === 'signup') && password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (mode === 'reset') {
      if (!resetToken.trim()) return 'Reset token is required.';
      if (newPassword.length < 6) return 'New password must be at least 6 characters.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);

    if (mode === 'login') {
      const res = await login(email.trim(), password);
      setSubmitting(false);
      if (!res.success) {
        setError(res.message);
        return;
      }
      showToast('Signed in successfully', 'success');
      navigate(redirectTo, { replace: true });
      return;
    }

    if (mode === 'signup') {
      const res = await signup(name.trim(), email.trim(), password);
      setSubmitting(false);
      if (!res.success) {
        setError(res.message);
        return;
      }
      showToast('Account created', 'success');
      navigate(redirectTo, { replace: true });
      return;
    }

    if (mode === 'forgot') {
      const res = await forgotPassword(email.trim());
      setSubmitting(false);
      if (!res.success) {
        setError(res.message);
        return;
      }
      setResetToken(res.resetToken || '');
      setInfo('Reset token generated. Enter your new password below.');
      setMode('reset');
      return;
    }

    if (mode === 'reset') {
      const res = await resetPassword(resetToken.trim(), newPassword);
      setSubmitting(false);
      if (!res.success) {
        setError(res.message);
        return;
      }
      setPassword('');
      setNewPassword('');
      setInfo('Password updated. You can sign in now.');
      setMode('login');
    }
  };

  const headingMap = {
    login: 'Sign in to CodeTrack',
    signup: 'Create your account',
    forgot: 'Reset your password',
    reset: 'Set a new password',
  };

  const subtitleMap = {
    login: 'Enter your credentials to access the compiler and problem set.',
    signup: 'Start solving DSA problems and tracking your submissions.',
    forgot: 'Enter your registered email to generate a reset token.',
    reset: 'Confirm the reset token and choose a new password.',
  };

  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <div className="brand-wordmark">
          <span className="brand-mark">
            <Terminal size={14} strokeWidth={1.5} />
          </span>
          <span>CodeTrack</span>
        </div>

        <button
          type="button"
          className="btn btn-icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun size={15} strokeWidth={1.5} />
          ) : (
            <Moon size={15} strokeWidth={1.5} />
          )}
        </button>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="auth-heading">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn${mode === 'login' || mode === 'forgot' || mode === 'reset' ? ' active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn${mode === 'signup' ? ' active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Register
            </button>
          </div>

          <h1 id="auth-heading" className="auth-title">
            {headingMap[mode]}
          </h1>
          <p className="auth-subtitle">{subtitleMap[mode]}</p>

          {error && (
            <div className="inline-error" role="alert">
              <AlertCircle size={15} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="inline-info" role="status">
              <CheckCircle2 size={15} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{info}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Shally Chauhan"
                  autoComplete="name"
                />
              </div>
            )}

            {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
              <div className="field">
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="auth-password">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => switchMode('forgot')}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="input-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={15} strokeWidth={1.5} />
                    ) : (
                      <Eye size={15} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div className="field">
                  <label htmlFor="auth-reset-token">Reset Token</label>
                  <input
                    id="auth-reset-token"
                    type="text"
                    className="input mono"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste reset token"
                  />
                </div>
                <div className="field">
                  <label htmlFor="auth-new-password">New Password</label>
                  <div className="input-wrap">
                    <input
                      id="auth-new-password"
                      type={showPassword ? 'text' : 'password'}
                      className="input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                    <button
                      type="button"
                      className="eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff size={15} strokeWidth={1.5} />
                      ) : (
                        <Eye size={15} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ height: '36px', marginTop: '4px' }}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={14} strokeWidth={1.5} className="spin" />
                  <span>Processing...</span>
                </>
              ) : mode === 'login' ? (
                'Sign In'
              ) : mode === 'signup' ? (
                'Create Account'
              ) : mode === 'forgot' ? (
                'Generate Reset Token'
              ) : (
                'Update Password'
              )}
            </button>

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}
