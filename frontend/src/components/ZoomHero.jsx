import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { copyToClipboard, formatDateVN, getRelativeDateLabel, getTodayISO } from '../utils/date';
import { useToast } from './Toast';

export function ZoomHero({ priorityData }) {
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState(null);

  const sessions = priorityData?.sessions || [];
  const mode = priorityData?.mode || 'empty';
  const today = getTodayISO();

  useEffect(() => {
    if (sessions.length > 0 && !sessions.some((s) => s.id === selectedId)) {
      setSelectedId(sessions[0].id);
    }
  }, [sessions, selectedId]);

  const active = sessions.find((s) => s.id === selectedId) || sessions[0] || null;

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
              Khi quản trị viên thêm lịch Zoom theo ngày, link phòng của ngày hôm nay sẽ tự động ưu tiên hiển thị tại đây.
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
    <div className="zoom-hero">
      <div className="zoom-hero-top">
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="zoom-hero-meta">
            <span className="hero-tag">{tagText}</span>
            <span className="hero-tag">{getRelativeDateLabel(active.date)}</span>
            <span className="hero-tag">
              {active.startTime || '--:--'} – {active.endTime || '--:--'}
            </span>
          </div>
          <h2 className="zoom-hero-title">{active.title}</h2>
          {active.note && <p className="zoom-hero-note">{active.note}</p>}
        </div>

        <div className="zoom-hero-actions">
          <a href={active.url} target="_blank" rel="noopener noreferrer" className="btn btn-white">
            Vào phòng Zoom
          </a>
          <Link to="/zoom" className="btn btn-ghost-light">
            Lịch Zoom
          </Link>
        </div>
      </div>

      <div className="zoom-hero-creds">
        {active.meetingId && (
          <button
            type="button"
            className="cred-chip"
            onClick={() => handleCopy(active.meetingId, 'Đã sao chép Meeting ID')}
          >
            <span className="cred-label">Meeting ID</span>
            <span className="cred-value">{active.meetingId}</span>
          </button>
        )}
        {active.passcode && (
          <button
            type="button"
            className="cred-chip"
            onClick={() => handleCopy(active.passcode, 'Đã sao chép Passcode')}
          >
            <span className="cred-label">Passcode</span>
            <span className="cred-value">{active.passcode}</span>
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
        <div className="zoom-switcher">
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
