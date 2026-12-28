import { useEffect, useMemo, useState, useCallback } from 'react';
import { api } from '../api/client';
import {
  copyToClipboard,
  formatDateVN,
  getRelativeDateLabel,
  getTodayISO,
  getZoomStatus,
} from '../utils/date';
import { useToast } from '../components/Toast';

export function PublicZoomPage() {
  const { showToast } = useToast();
  const today = getTodayISO();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, today: 0, upcoming: 0, past: 0 });
  const [status, setStatus] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadZooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getZooms({ today, status, date: filterDate });
      setItems(res.items || []);
      setSummary(res.summary || { total: 0, today: 0, upcoming: 0, past: 0 });
    } catch (err) {
      showToast(err.message || 'Không thể tải lịch Zoom', 'error');
    } finally {
      setLoading(false);
    }
  }, [today, status, filterDate, showToast]);

  useEffect(() => {
    loadZooms();
  }, [loadZooms]);

  const groupedDates = useMemo(() => {
    const map = new Map();
    items.forEach((z) => {
      if (!map.has(z.date)) map.set(z.date, []);
      map.get(z.date).push(z);
    });
    const rank = (d) => (d === today ? 0 : d > today ? 1 : 2);
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return ra === 2 ? b.localeCompare(a) : a.localeCompare(b);
    });
  }, [items, today]);

  const handleCopy = async (val, msg) => {
    await copyToClipboard(val);
    showToast(msg, 'success');
  };

  return (
    <section aria-labelledby="public-zoom-heading">
      <div className="section-header">
        <div>
          <h1 className="page-title" id="public-zoom-heading">
            Lịch phòng Zoom theo ngày
          </h1>
          <p className="page-desc">
            Mỗi ngày thi sử dụng đường dẫn Zoom riêng. Link của ngày hôm nay được ưu tiên hiển thị trực tiếp trên Dashboard.
          </p>
        </div>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <div className="stat-label">Tổng số buổi Zoom</div>
          <div className="stat-value">{summary.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Hôm nay ({formatDateVN(today)})</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {summary.today}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Sắp tới</div>
          <div className="stat-value" style={{ color: 'var(--zoom)' }}>
            {summary.upcoming}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Đã qua</div>
          <div className="stat-value" style={{ color: 'var(--text-muted)' }}>
            {summary.past}
          </div>
        </div>
      </div>

      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="filter-chips" role="group" aria-label="Lọc trạng thái lịch Zoom">
            {[
              ['all', 'Tất cả'],
              ['today', 'Hôm nay'],
              ['upcoming', 'Sắp tới'],
              ['past', 'Đã qua'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chip${status === key ? ' is-active' : ''}`}
                onClick={() => setStatus(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="toolbar-right">
            <input
              type="date"
              className="form-control"
              style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              aria-label="Lọc theo ngày cụ thể"
            />
            {filterDate && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setFilterDate('')}>
                Bỏ lọc ngày
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p style={{ margin: 0 }}>Đang tải lịch Zoom...</p>
        </div>
      ) : groupedDates.length === 0 ? (
        <div className="empty-state">
          <h3>Chưa có buổi Zoom nào khớp bộ lọc</h3>
          <p>Thử chọn trạng thái "Tất cả" hoặc bỏ lọc ngày.</p>
        </div>
      ) : (
        groupedDates.map(([date, sessions]) => {
          const st = getZoomStatus(date, today);
          return (
            <div key={date} className="zoom-date-group">
              <div className="zoom-date-header">
                <h2 className="zoom-date-title">{getRelativeDateLabel(date)}</h2>
                {st === 'today' ? (
                  <span className="badge badge-today">Ưu tiên hiển thị Dashboard</span>
                ) : st === 'upcoming' ? (
                  <span className="badge badge-upcoming">Sắp tới</span>
                ) : (
                  <span className="badge badge-past">Đã qua</span>
                )}
              </div>

              <div className="zoom-list">
                {sessions.map((z) => (
                  <article
                    key={z.id}
                    className={`zoom-card${st === 'today' ? ' is-today' : ''}${z.isPinned ? ' is-pinned' : ''}`}
                  >
                    <div className="zoom-card-left">
                      <div className="zoom-time-box">
                        <div className="zoom-time-start">{z.startTime || '--:--'}</div>
                        <div className="zoom-time-end">{z.endTime || '--:--'}</div>
                      </div>
                      <div className="zoom-card-info">
                        <div className="zoom-card-title-row">
                          <h3 className="zoom-card-title">{z.title}</h3>
                          {z.isPinned && <span className="badge badge-pin">Đang ghim ưu tiên</span>}
                        </div>
                        {z.note && <p className="zoom-card-note">{z.note}</p>}
                        <div className="zoom-creds-inline">
                          {z.meetingId && (
                            <button
                              type="button"
                              className="inline-cred-btn"
                              onClick={() => handleCopy(z.meetingId, 'Đã sao chép Meeting ID')}
                            >
                              ID: <strong>{z.meetingId}</strong>
                            </button>
                          )}
                          {z.passcode && (
                            <button
                              type="button"
                              className="inline-cred-btn"
                              onClick={() => handleCopy(z.passcode, 'Đã sao chép Passcode')}
                            >
                              Pass: <strong>{z.passcode}</strong>
                            </button>
                          )}
                          <button
                            type="button"
                            className="inline-cred-btn"
                            onClick={() => handleCopy(z.url, 'Đã sao chép link Zoom')}
                          >
                            Sao chép URL
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="zoom-card-actions">
                      <a href={z.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                        Vào Zoom
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
