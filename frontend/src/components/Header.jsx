import { NavLink, Link } from 'react-router-dom';
import { formatDateVN, getTodayISO, getWeekdayVN } from '../utils/date';

export function Header() {
  const today = getTodayISO();

  return (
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

        <nav className="nav-tabs" aria-label="Điều hướng chính">
          <NavLink to="/" end className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
            <span>Tra cứu Thi</span>
          </NavLink>
          <NavLink to="/zoom" className={({ isActive }) => `nav-tab${isActive ? ' is-active' : ''}`}>
            <span>Lịch Zoom</span>
          </NavLink>
        </nav>

        <div className="header-right">
          <div className="header-date" aria-label="Ngày hôm nay">
            <span>{`${getWeekdayVN(today)}, ${formatDateVN(today)}`}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
