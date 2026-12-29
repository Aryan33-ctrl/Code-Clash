import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import { useAuthStore } from './stores/authStore';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import ToastContainer from './components/ToastContainer';
import LandingPage from './pages/LandingPage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const CreateRoomPage = lazy(() => import('./pages/CreateRoomPage'));
const JoinRoomPage = lazy(() => import('./pages/JoinRoomPage'));
const LobbyPage = lazy(() => import('./pages/LobbyPage'));
const ArenaPage = lazy(() => import('./pages/ArenaPage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-cyan">
        <Cpu className="h-5 w-5 animate-spin" />
        <span className="font-hud uppercase tracking-widest">Loading Sector…</span>
      </div>
    </div>
  );
}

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
    // Pre-warm the backend (e.g. Render cold start) while the user interacts with auth pages
    if (import.meta.env.PROD) {
      const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
      fetch(`${base}/api/health`, { method: 'GET', mode: 'cors' }).catch(() => {});
    }
  }, [bootstrap]);

  // Full-screen immersion for Coding Arena
  const isArenaRoute = /^\/match\/[^/]+$/.test(location.pathname);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-surface text-ink">
        {!isArenaRoute && <Navbar />}

        <main className="flex-1">
          <Suspense fallback={<RouteLoader />}>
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
          </Suspense>
        </main>

        <ToastContainer />
      </div>
    </ErrorBoundary>
  );
}
