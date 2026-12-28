import { useEffect, useMemo, useState, useCallback } from 'react';
import { api } from '../api/client';
import { copyToClipboard, getTodayISO } from '../utils/date';
import { ZoomHero } from '../components/ZoomHero';
import { QRImage } from '../components/QRImage';
import { QRLightbox } from '../components/QRLightbox';
import { CardPattern } from '../components/CardPattern';
import { CandidateRosterSection } from '../components/CandidateRosterSection';
import { assignCardThemes } from '../utils/cardTheme';
import { useToast } from '../components/Toast';

const ZOOM_CACHE_KEY = 'thicu_priority_zoom_v1';

function readInitialPriorityZoom(today) {
  if (typeof window !== 'undefined' && window.__INITIAL_ZOOM__) {
    return window.__INITIAL_ZOOM__;
  }
  try {
    const raw = localStorage.getItem(ZOOM_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.today === today) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function PublicDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('exams'); // 'exams' | 'roster'
  const [exams, setExams] = useState([]);
  const [groups, setGroups] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [candidateDates, setCandidateDates] = useState([]);
  const [candidateTodayCount, setCandidateTodayCount] = useState(0);

  const [currentDay, setCurrentDay] = useState(() => getTodayISO());
  const [priorityZoom, setPriorityZoom] = useState(() => readInitialPriorityZoom(getTodayISO()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [layout, setLayout] = useState(() => localStorage.getItem('thicu_layout') || 'grid');
  const [qrExam, setQrExam] = useState(null);

  const loadData = useCallback(async (targetDay = currentDay) => {
    setLoading(true);
    setError('');
    try {
      const [examRes, zoomRes, candRes] = await Promise.all([
        api.getExams(),
        api.getPriorityZoom(targetDay),
        api.getCandidates({ today: targetDay }).catch(() => ({ items: [], dates: [], summary: { today: 0 } })),
      ]);
      setExams(examRes.items || []);
      setGroups(examRes.groups || []);
      setPriorityZoom(zoomRes);
      setCandidates(candRes.items || []);
      setCandidateDates(candRes.dates || []);
      setCandidateTodayCount(candRes.summary?.today || 0);
      try {
        localStorage.setItem(ZOOM_CACHE_KEY, JSON.stringify(zoomRes));
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [currentDay]);

  useEffect(() => {
    loadData(currentDay);
  }, [loadData, currentDay]);

  // Automatically refresh Zoom banner & today's roster when the calendar day rolls over
  useEffect(() => {
    const checkDateChange = () => {
      const nowDay = getTodayISO();
      if (nowDay !== currentDay) {
        setCurrentDay(nowDay);
      }
    };
    const timer = setInterval(checkDateChange, 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDateChange();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [currentDay]);

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((exam) => {
      if (selectedGroup !== 'all' && exam.groupName !== selectedGroup) return false;
      if (!q) return true;
      return (
        exam.name.toLowerCase().includes(q) ||
        exam.code.toLowerCase().includes(q) ||
        exam.groupName.toLowerCase().includes(q) ||
        exam.url.toLowerCase().includes(q) ||
        exam.note.toLowerCase().includes(q)
      );
    });
  }, [exams, search, selectedGroup]);

  const cardThemes = useMemo(() => assignCardThemes(filteredExams), [filteredExams]);

  const changeLayout = (next) => {
    setLayout(next);
    localStorage.setItem('thicu_layout', next);
  };

  const handleCopyUrl = async (url) => {
    await copyToClipboard(url);
    showToast('Đã sao chép đường dẫn thi', 'success');
  };

  return (
    <section className="public-dashboard" aria-labelledby="dashboard-heading">
      <div className="dashboard-fixed-top">
        <ZoomHero priorityData={priorityZoom} loading={loading} />

        <div className="section-header dashboard-section-header">
          <div>
            <h1 className="page-title" id="dashboard-heading">
              {activeTab === 'exams' ? 'Danh sách chuyên khoa thi' : 'Danh sách thí sinh dự thi'}
            </h1>
            <p className="page-desc">
              {activeTab === 'exams'
                ? 'Nhấn vào đường dẫn để mở link thi, hoặc nhấn vào mã QR để phóng to tối đa cho thí sinh quét.'
                : 'Hiển thị danh sách thí sinh trong ngày hôm nay hoặc chọn theo từng ngày thi.'}
            </p>
          </div>

          <div className="dashboard-mode-tabs" role="tablist" aria-label="Chuyển đổi danh sách">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'exams'}
              className={`dashboard-mode-tab${activeTab === 'exams' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('exams')}
            >
              <span>Chuyên khoa thi</span>
              <span className="dashboard-mode-badge">{exams.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'roster'}
              className={`dashboard-mode-tab${activeTab === 'roster' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('roster')}
            >
              <span>Danh sách thi</span>
              <span className="dashboard-mode-badge">
                {candidateTodayCount > 0 ? `${candidateTodayCount} hôm nay` : candidates.length}
              </span>
            </button>
          </div>
        </div>

        {activeTab === 'exams' && (
          <div className="toolbar-card">
            <div className="toolbar-row">
              <div className="search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  className="search-input"
                  placeholder="Tìm tên chuyên khoa, mã khoa, ghi chú..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Xóa tìm kiếm"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="toolbar-right">
                <span className="result-count">{filteredExams.length} chuyên khoa</span>
                <div className="view-toggle" role="group" aria-label="Chế độ hiển thị">
                  <button
                    type="button"
                    className={`view-toggle-btn${layout === 'grid' ? ' is-active' : ''}`}
                    onClick={() => changeLayout('grid')}
                  >
                    Thẻ
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn${layout === 'table' ? ' is-active' : ''}`}
                    onClick={() => changeLayout('table')}
                  >
                    Bảng
                  </button>
                </div>
              </div>
            </div>

            {groups.length > 0 && (
              <div className="filter-chips" role="group" aria-label="Lọc theo nhóm chuyên khoa">
                <button
                  type="button"
                  className={`chip${selectedGroup === 'all' ? ' is-active' : ''}`}
                  onClick={() => setSelectedGroup('all')}
                >
                  Tất cả ({exams.length})
                </button>
                {groups.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    className={`chip${selectedGroup === g.name ? ' is-active' : ''}`}
                    onClick={() => setSelectedGroup(g.name)}
                  >
                    {g.name} ({g.count})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={activeTab === 'roster' ? 'dashboard-roster-host' : 'exam-list-scroll'}>
        {activeTab === 'roster' ? (
          <CandidateRosterSection
            candidates={candidates}
            dates={candidateDates}
            today={currentDay}
            loading={loading}
          />
        ) : loading ? (
          <div className="empty-state">
            <p style={{ margin: 0 }}>Đang tải danh sách chuyên khoa...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <h3>Không thể kết nối máy chủ</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => loadData(currentDay)}>
              Thử lại
            </button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="empty-state">
            <h3>Không tìm thấy chuyên khoa phù hợp</h3>
            <p>Thử thay đổi từ khóa tìm kiếm hoặc chọn nhóm &quot;Tất cả&quot;.</p>
            {(search || selectedGroup !== 'all') && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSearch('');
                  setSelectedGroup('all');
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : layout === 'grid' ? (
          <div className="exam-grid">
            {filteredExams.map((exam, idx) => {
              const theme = cardThemes[idx];
              const themeVars = {
                '--card-accent': theme.accent,
                '--card-accent-hover': theme.accentHover,
                '--card-tint': theme.tint,
                '--card-tint-end': theme.tintEnd,
                '--card-border': theme.border,
                '--card-badge-bg': theme.badgeBg,
                '--card-badge-text': theme.badgeText,
                '--card-shadow': theme.shadow,
              };
              return (
                <article key={exam.id} className="exam-card is-themed" style={themeVars}>
                  <CardPattern pattern={theme.pattern} accent={theme.accent} />

                  <div className="exam-card-body">
                    <div className="exam-card-badges">
                      {exam.code && <span className="exam-code">{exam.code}</span>}
                      {exam.groupName && <span className="badge badge-group">{exam.groupName}</span>}
                    </div>
                    <h3 className="exam-card-title">{exam.name}</h3>
                    {exam.note && <p className="exam-card-note">{exam.note}</p>}
                    <a
                      href={exam.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="exam-url-link"
                      title={exam.url}
                    >
                      {exam.url}
                    </a>
                    <div className="exam-card-actions">
                      <a href={exam.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                        Mở link thi
                      </a>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleCopyUrl(exam.url)}
                      >
                        Sao chép
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="qr-tile"
                    onClick={() => setQrExam(exam)}
                    aria-label={`Phóng to mã QR của ${exam.name}`}
                    title="Nhấn để phóng to tối đa mã QR"
                  >
                    <QRImage exam={exam} className="qr-tile-img" />
                    <span className="qr-tile-label">Phóng to</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 56 }}>STT</th>
                  <th>Chuyên khoa</th>
                  <th>Nhóm</th>
                  <th>Đường dẫn thi</th>
                  <th style={{ textAlign: 'center', width: 96 }}>Mã QR</th>
                  <th style={{ width: 150 }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.map((exam, idx) => (
                  <tr key={exam.id}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{idx + 1}</td>
                    <td>
                      <div className="table-name">{exam.name}</div>
                      {exam.note && <div className="table-sub">{exam.note}</div>}
                    </td>
                    <td>
                      {exam.groupName ? (
                        <span className="badge badge-group">{exam.groupName}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <a
                        href={exam.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="table-url-link"
                        title={exam.url}
                      >
                        {exam.url}
                      </a>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="qr-thumb-sm"
                        onClick={() => setQrExam(exam)}
                        title="Phóng to mã QR"
                      >
                        <QRImage exam={exam} />
                      </button>
                    </td>
                    <td>
                      <div className="table-actions">
                        <a href={exam.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                          Vào thi
                        </a>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleCopyUrl(exam.url)}
                        >
                          Copy
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <QRLightbox exam={qrExam} onClose={() => setQrExam(null)} />
    </section>
  );
}
