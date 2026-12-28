import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { ToastProvider } from './components/Toast';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { PublicDashboard } from './pages/PublicDashboard';
import { PublicRosterPage } from './pages/PublicRosterPage';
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

  const isLockedPublicPage =
    location.pathname === '/' || location.pathname === '/danh-sach-thi';

  // Public site (/ , /danh-sach-thi, /zoom) — always shows Copyright footer
  return (
    <div className={`public-layout${isLockedPublicPage ? ' is-dashboard-home' : ''}`}>
      <Header />
      <main className={`main-container${isLockedPublicPage ? ' is-dashboard-locked' : ''}`}>
        <Routes>
          <Route path="/" element={<PublicDashboard />} />
          <Route path="/danh-sach-thi" element={<PublicRosterPage />} />
          <Route path="/zoom" element={<PublicZoomPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer compact={isLockedPublicPage} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AuthProvider>
            <AppLayout />
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
