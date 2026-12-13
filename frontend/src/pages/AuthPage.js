import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Terminal, Sun, Moon, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage({ initialMode = 'login' }) {
    const { isAuthenticated, login, signup } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();

    const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const redirectTo = location.state?.from?.pathname || '/problems';

    useEffect(() => {
        setMode(initialMode);
        setError('');
        setShowPassword(false);
    }, [initialMode]);

    useEffect(() => {
        if (isAuthenticated) {
            navigate(redirectTo, { replace: true });
        }
    }, [isAuthenticated, navigate, redirectTo]);

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setError('');
        setShowPassword(false);
    };

    const validate = () => {
        if (mode === 'signup' && name.trim().length < 2) {
            return 'Name must be at least 2 characters.';
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return 'Enter a valid email address.';
        }
        if (password.length < 6) {
            return 'Password must be at least 6 characters.';
        }
        return '';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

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
    };

    const headingMap = {
        login: 'Sign in to CodeTrack',
        signup: 'Create your account',
    };

    const subtitleMap = {
        login: 'Enter your credentials to access the compiler and problem set.',
        signup: 'Start solving DSA problems and tracking your submissions.',
    };

    return (
        <div className="auth-shell">
            <header className="auth-topbar">
                <Link to="/" className="brand-wordmark">
                    <span className="brand-mark">
                        <Terminal size={14} strokeWidth={1.5} />
                    </span>
                    <span>CodeTrack</span>
                </Link>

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
                            className={`auth-tab-btn${mode === 'login' ? ' active' : ''}`}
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

                        <div className="field">
                            <label htmlFor="auth-password">Password</label>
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
                            ) : (
                                'Create Account'
                            )}
                        </button>
                    </form>
                </section>
            </main>
        </div>
    );
}
