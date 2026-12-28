import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { Header } from './components/Header';
import { PublicDashboard } from './pages/PublicDashboard';
import { PublicZoomPage } from './pages/PublicZoomPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPortalPage } from './pages/AdminPortalPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Header />
          <main className="main-container">
            <Routes>
              <Route path="/" element={<PublicDashboard />} />
              <Route path="/zoom" element={<PublicZoomPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminPortalPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="site-footer">
            Cổng Tra cứu Kỳ thi &amp; Lịch Zoom — React + Vite + Node.js + MySQL
          </footer>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
