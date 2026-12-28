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
  const isAdminWorkspace =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isAdminLogin = location.pathname === '/admin/login';

  if (isAdminWorkspace && !isAdminLogin) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPortalPage />} />
        <Route path="/admin/*" element={<AdminPortalPage />} />
      </Routes>
    );
  }

  return (
    <>
      <Header />
      <main className="main-container">
        <Routes>
          <Route path="/" element={<PublicDashboard />} />
          <Route path="/zoom" element={<PublicZoomPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer">
        Cổng Tra cứu Kỳ thi &amp; Lịch Zoom — React + Vite + Node.js + MySQL
      </footer>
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
