import { NavLink, Link } from 'react-router-dom';
import { formatDateVN, getTodayISO, getWeekdayVN } from '../utils/date';

export function Header() {
  const today = getTodayISO();
  const shortDate = formatDateVN(today).slice(0, 5); // DD/MM

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                <path d="M9 8h6" />
                <path d="M9 12h4" />
              </svg>
            </div>
            <div>
              <div className="brand-title">Cổng Thi &amp; Zoom</div>
              <div className="brand-subtitle">Tra cứu chuyên khoa &amp; phòng thi</div>
            </div>
          </Link>

          <nav className="nav-tabs desktop-nav" aria-label="Điều hướng chính">
            <NavLink to="/" end className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
              <span>Tra cứu Thi</span>
            </NavLink>
            <NavLink to="/zoom" className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
              <span>Lịch Zoom</span>
            </NavLink>
          </nav>

          <div className="header-right">
            <div className="header-date header-date-full" aria-label="Ngày hôm nay">
              <span>{`${getWeekdayVN(today)}, ${formatDateVN(today)}`}</span>
            </div>
            <div className="header-date header-date-short" aria-label="Ngày hôm nay">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{shortDate}</span>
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
