import { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Terminal,
  Sun,
  Moon,
  History,
  LogOut,
  ChevronDown,
  Code2,
  ListChecks,
  Clock,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar({ onOpenHistory, rightSlot = null }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    showToast('Logged out', 'info');
    navigate('/login', { replace: true });
  };

  const initial = (user?.name?.charAt(0) || 'U').toUpperCase();

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <Link to="/problems" className="brand-wordmark">
          <span className="brand-mark">
            <Terminal size={14} strokeWidth={1.5} />
          </span>
          <span>CodeTrack</span>
        </Link>

        <nav className="nav-tabs" aria-label="Primary Navigation">
          <NavLink
            to="/problems"
            className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}
          >
            <ListChecks size={14} strokeWidth={1.5} />
            <span>Problems</span>
          </NavLink>
          <NavLink
            to="/workspace"
            className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}
          >
            <Code2 size={14} strokeWidth={1.5} />
            <span>Workspace</span>
          </NavLink>
          <NavLink
            to="/history"
            className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}
          >
            <Clock size={14} strokeWidth={1.5} />
            <span>Submissions</span>
          </NavLink>
        </nav>
      </div>

      <div className="navbar-right">
        {rightSlot}

        {onOpenHistory && (
          <button
            type="button"
            className="btn"
            onClick={onOpenHistory}
            title="Submission History"
          >
            <History size={14} strokeWidth={1.5} />
            <span>History</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun size={15} strokeWidth={1.5} />
          ) : (
            <Moon size={15} strokeWidth={1.5} />
          )}
        </button>

        <div className="user-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="user-chip"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
          >
            <span className="user-avatar">{initial}</span>
            <span>{user?.name || 'Account'}</span>
            <ChevronDown size={13} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          </button>

          {menuOpen && (
            <div className="dropdown-menu" role="menu">
              <div className="dropdown-header">
                <div className="dropdown-name">{user?.name || 'Developer'}</div>
                <div className="dropdown-email">{user?.email || ''}</div>
              </div>
              <Link
                to="/problems"
                className="dropdown-item"
                onClick={() => setMenuOpen(false)}
              >
                <ListChecks size={14} strokeWidth={1.5} />
                <span>Problems Dashboard</span>
              </Link>
              <Link
                to="/workspace"
                className="dropdown-item"
                onClick={() => setMenuOpen(false)}
              >
                <Code2 size={14} strokeWidth={1.5} />
                <span>Compiler Workspace</span>
              </Link>
              <Link
                to="/history"
                className="dropdown-item"
                onClick={() => setMenuOpen(false)}
              >
                <Clock size={14} strokeWidth={1.5} />
                <span>Submission History</span>
              </Link>
              <button
                type="button"
                className="dropdown-item danger"
                onClick={handleLogout}
              >
                <LogOut size={14} strokeWidth={1.5} />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
