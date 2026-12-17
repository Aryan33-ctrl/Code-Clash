import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import { useAuthStore } from './stores/authStore';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import ToastContainer from './components/ToastContainer';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import DashboardPage from './pages/DashboardPage';
import CreateRoomPage from './pages/CreateRoomPage';
import JoinRoomPage from './pages/JoinRoomPage';
import LobbyPage from './pages/LobbyPage';
import ArenaPage from './pages/ArenaPage';
import ResultsPage from './pages/ResultsPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import LeaderboardPage from './pages/LeaderboardPage';

function RequireAuth({ children }) {
  const user = useAuthStore((s) => s.user);
  const bootstrapping = useAuthStore((s) => s.bootstrapping);

  if (bootstrapping) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-cyan">
          <Cpu className="h-5 w-5 animate-spin" />
          <span className="font-hud uppercase tracking-widest">Restoring Session…</span>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-6xl font-black text-cyan">404</p>
      <h1 className="mt-3 font-display text-xl font-bold uppercase text-white">
        Sector Not Found
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        The requested arena coordinates do not exist.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Return to Base
      </Link>
    </section>
  );
}

export default function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const location = useLocation();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Full-screen immersion for Coding Arena
  const isArenaRoute = /^\/match\/[^/]+$/.test(location.pathname);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-surface text-ink">
        {!isArenaRoute && <Navbar />}

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <DashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <ProfilePage />
                </RequireAuth>
              }
            />
            <Route
              path="/history"
              element={
                <RequireAuth>
                  <HistoryPage />
                </RequireAuth>
              }
            />
            <Route
              path="/rooms/create"
              element={
                <RequireAuth>
                  <CreateRoomPage />
                </RequireAuth>
              }
            />
            <Route
              path="/rooms/join"
              element={
                <RequireAuth>
                  <JoinRoomPage />
                </RequireAuth>
              }
            />
            <Route
              path="/rooms/:roomId"
              element={
                <RequireAuth>
                  <LobbyPage />
                </RequireAuth>
              }
            />
            <Route
              path="/match/:matchId"
              element={
                <RequireAuth>
                  <ArenaPage />
                </RequireAuth>
              }
            />
            <Route
              path="/match/:matchId/results"
              element={
                <RequireAuth>
                  <ResultsPage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        <ToastContainer />
      </div>
    </ErrorBoundary>
  );
}
