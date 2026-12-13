import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ToastContainer from './components/ToastContainer';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';
import ProblemsDashboardPage from './pages/ProblemsDashboardPage';
import CompilerWorkspacePage from './pages/CompilerWorkspacePage';
import SubmissionsPage from './pages/SubmissionsPage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/signup" element={<AuthPage initialMode="signup" />} />

              <Route
                path="/problems"
                element={
                  <ProtectedRoute>
                    <ProblemsDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/workspace"
                element={
                  <ProtectedRoute>
                    <CompilerWorkspacePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/workspace/:problemId"
                element={
                  <ProtectedRoute>
                    <CompilerWorkspacePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <SubmissionsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
