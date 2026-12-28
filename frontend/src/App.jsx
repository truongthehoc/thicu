import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Header } from './components/Header';
import { PublicDashboard } from './pages/PublicDashboard';
import { PublicZoomPage } from './pages/PublicZoomPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPortalPage } from './pages/AdminPortalPage';

function AppLayout() {
  const location = useLocation();
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  // Completely standalone Admin routes (/admin and /admin/login) — no public header/footer
  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminPortalPage />} />
        <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
      </Routes>
    );
  }

  const isDashboardHome = location.pathname === '/';

  // Public site only (/ and /zoom)
  return (
    <>
      <Header />
      <main className={`main-container${isDashboardHome ? ' is-dashboard-locked' : ''}`}>
        <Routes>
          <Route path="/" element={<PublicDashboard />} />
          <Route path="/zoom" element={<PublicZoomPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isDashboardHome && (
        <footer className="site-footer">
          Cổng Tra cứu Kỳ thi &amp; Lịch Zoom
        </footer>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppLayout />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
