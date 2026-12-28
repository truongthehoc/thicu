import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { copyToClipboard, formatDateVN, getRelativeDateLabel, getTodayISO } from '../utils/date';
import { useToast } from './Toast';

export function ZoomHero({ priorityData, loading = false }) {
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState(null);
  const [mobileCollapsed, setMobileCollapsed] = useState(false);

  const sessions = priorityData?.sessions || [];
  const mode = priorityData?.mode || 'empty';
  const today = getTodayISO();

  useEffect(() => {
    if (sessions.length > 0 && !sessions.some((s) => s.id === selectedId)) {
      setSelectedId(sessions[0].id);
    }
  }, [sessions, selectedId]);

  const active = sessions.find((s) => s.id === selectedId) || sessions[0] || null;

  // Never flash the "empty" message while data is still loading on initial paint
  if (!active && (loading || priorityData === null)) {
    return (
      <div className="zoom-hero is-loading" aria-busy="true" aria-label="Đang tải thông tin phòng Zoom">
        <div className="zoom-hero-top">
          <div style={{ flex: 1 }}>
            <div className="zoom-hero-meta">
              <span className="zoom-skeleton-pill" style={{ width: 132 }} />
              <span className="zoom-skeleton-pill" style={{ width: 118 }} />
            </div>
            <div className="zoom-skeleton-title" />
          </div>
          <div className="zoom-hero-actions">
            <span className="zoom-skeleton-btn" />
          </div>
        </div>
        <div className="zoom-hero-creds">
          <span className="zoom-skeleton-pill" style={{ width: 150, height: 32 }} />
          <span className="zoom-skeleton-pill" style={{ width: 110, height: 32 }} />
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div className="zoom-hero is-empty">
        <div className="zoom-hero-top">
          <div>
            <div className="zoom-hero-meta">
              <span className="hero-tag">Lịch Zoom hôm nay</span>
            </div>
            <h2 className="zoom-hero-title">Chưa có phòng Zoom nào được cấu hình</h2>
            <p className="zoom-hero-note">
              Khi có lịch Zoom theo ngày, link phòng của ngày hôm nay sẽ tự động ưu tiên hiển thị tại đây.
            </p>
          </div>
          <div className="zoom-hero-actions">
            <Link to="/zoom" className="btn btn-outline">
              Xem lịch Zoom
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isToday = active.date === today;
  const tagText = isToday
    ? 'Link Zoom hôm nay'
    : active.isPinned
      ? 'Đang ghim ưu tiên'
      : 'Buổi Zoom sắp tới';

  const handleCopy = async (text, msg) => {
    await copyToClipboard(text);
    showToast(msg, 'success');
  };

  return (
    <div className={`zoom-hero${mobileCollapsed ? ' is-mobile-collapsed' : ''}`}>
      <div className="zoom-hero-top">
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="zoom-hero-meta">
            <span className="hero-tag hero-tag-live">
              <span className="hero-live-dot" aria-hidden="true" />
              {tagText}
            </span>
            <span className="hero-tag">{getRelativeDateLabel(active.date)}</span>
            <span className="hero-tag">
              {active.startTime || '--:--'} – {active.endTime || '--:--'}
            </span>
            <button
              type="button"
              className="zoom-mobile-toggle"
              onClick={() => setMobileCollapsed((v) => !v)}
              aria-expanded={!mobileCollapsed}
            >
              <span>{mobileCollapsed ? 'Chi tiết' : 'Thu gọn'}</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                style={{
                  transform: mobileCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms ease',
                }}
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
          </div>
          <h2 className="zoom-hero-title">{active.title}</h2>
          {active.note && <p className="zoom-hero-note zoom-collapsible">{active.note}</p>}
        </div>

        <div className="zoom-hero-actions">
          <a href={active.url} target="_blank" rel="noopener noreferrer" className="btn btn-white zoom-join-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <span>Vào phòng Zoom</span>
          </a>
          <Link to="/zoom" className="btn btn-ghost-light zoom-schedule-btn">
            Lịch Zoom
          </Link>
        </div>
      </div>

      <div className="zoom-hero-creds zoom-collapsible">
        {active.meetingId && (
          <button
            type="button"
            className="cred-chip"
            onClick={() => handleCopy(active.meetingId, 'Đã sao chép Meeting ID')}
          >
            <span className="cred-label">ID</span>
            <span className="cred-value">{active.meetingId}</span>
            <svg className="cred-copy-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        )}
        {active.passcode && (
          <button
            type="button"
            className="cred-chip"
            onClick={() => handleCopy(active.passcode, 'Đã sao chép Passcode')}
          >
            <span className="cred-label">Pass</span>
            <span className="cred-value">{active.passcode}</span>
            <svg className="cred-copy-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="cred-chip"
          onClick={() => handleCopy(active.url, 'Đã sao chép link Zoom')}
        >
          <span className="cred-label">Sao chép URL</span>
        </button>
      </div>

      {sessions.length > 1 && (
        <div className="zoom-switcher zoom-collapsible">
          <span className="zoom-switcher-label">{mode === 'upcoming' ? 'Các ca sắp tới:' : 'Ca hôm nay:'}</span>
          {sessions.map((z) => (
            <button
              key={z.id}
              type="button"
              className={`zoom-switch-btn${z.id === active.id ? ' is-active' : ''}`}
              onClick={() => setSelectedId(z.id)}
            >
              <span>{z.startTime || '--:--'}</span>
              <span>
                {z.date !== today
                  ? formatDateVN(z.date)
                  : `${z.title.slice(0, 26)}${z.title.length > 26 ? '…' : ''}`}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
