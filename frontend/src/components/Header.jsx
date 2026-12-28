import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { formatClockDateVN, formatShortClockDateVN } from '../utils/date';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const { settings } = useSettings();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <BrandLogo logoUrl={settings.logoUrl} alt={settings.appName} />
            <div className="brand-copy">
              <div className="brand-title">{settings.appName}</div>
              {settings.appDescription && (
                <div className="brand-subtitle">{settings.appDescription}</div>
              )}
            </div>
          </Link>

          <nav className="nav-tabs desktop-nav" aria-label="Điều hướng chính">
            <NavLink to="/" end className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
              <span>Tra cứu Thi</span>
            </NavLink>
            <NavLink to="/danh-sach-thi" className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
              <span>Danh sách thi</span>
            </NavLink>
            <NavLink to="/zoom" className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
              <span>Lịch Zoom</span>
            </NavLink>
          </nav>

          <div className="header-right">
            <div className="header-date header-date-full" aria-label="Thời gian hiện tại">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span className="header-clock-text">{formatClockDateVN(now)}</span>
            </div>
            <div className="header-date header-date-short" aria-label="Thời gian hiện tại">
              <span className="header-clock-text">{formatShortClockDateVN(now)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
        <NavLink to="/" end className={({ isActive }) => `mobile-tab${isActive ? ' is-active' : ''}`}>
          <span className="mobile-tab-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </span>
          <span className="mobile-tab-label">Tra cứu Thi</span>
        </NavLink>

        <NavLink to="/danh-sach-thi" className={({ isActive }) => `mobile-tab${isActive ? ' is-active' : ''}`}>
          <span className="mobile-tab-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <span className="mobile-tab-label">Danh sách thi</span>
        </NavLink>

        <NavLink to="/zoom" className={({ isActive }) => `mobile-tab${isActive ? ' is-active' : ''}`}>
          <span className="mobile-tab-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
          </span>
          <span className="mobile-tab-label">Lịch Zoom</span>
        </NavLink>
      </nav>
    </>
  );
}
