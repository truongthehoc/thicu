import { useEffect, useMemo, useState, useCallback } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import {
  formatDateVN,
  getRelativeDateLabel,
  getTodayISO,
  getZoomStatus,
} from '../utils/date';
import { QRImage } from '../components/QRImage';
import { QRLightbox } from '../components/QRLightbox';
import { ExamFormModal } from '../components/ExamFormModal';
import { ZoomFormModal } from '../components/ZoomFormModal';
import { ImportModal } from '../components/ImportModal';
import { PasswordModal } from '../components/PasswordModal';
import { useToast } from '../components/Toast';

export function AdminPortalPage() {
  const { isAuthenticated, checking, admin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const today = getTodayISO();

  const [tab, setTab] = useState('exams'); // 'exams' | 'zooms'
  const [exams, setExams] = useState([]);
  const [groups, setGroups] = useState([]);
  const [zooms, setZooms] = useState([]);
  const [zoomSummary, setZoomSummary] = useState({ total: 0, today: 0, upcoming: 0, past: 0 });
  const [loading, setLoading] = useState(true);

  const [examSearch, setExamSearch] = useState('');
  const [zoomStatus, setZoomStatus] = useState('all');
  const [zoomDate, setZoomDate] = useState('');

  const [qrExam, setQrExam] = useState(null);
  const [editingExam, setEditingExam] = useState(undefined); // undefined = closed, null = new, object = edit
  const [editingZoom, setEditingZoom] = useState(undefined);
  const [showImport, setShowImport] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [examRes, zoomRes] = await Promise.all([
        api.getExams(),
        api.getZooms({ today }),
      ]);
      setExams(examRes.items || []);
      setGroups(examRes.groups || []);
      setZooms(zoomRes.items || []);
      setZoomSummary(zoomRes.summary || { total: 0, today: 0, upcoming: 0, past: 0 });
    } catch (err) {
      showToast(err.message || 'Không thể tải dữ liệu quản trị', 'error');
    } finally {
      setLoading(false);
    }
  }, [today, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAll();
    }
  }, [isAuthenticated, loadAll]);

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q) ||
        e.groupName.toLowerCase().includes(q) ||
        e.url.toLowerCase().includes(q)
    );
  }, [exams, examSearch]);

  const filteredZooms = useMemo(() => {
    return zooms.filter((z) => {
      if (zoomDate && z.date !== zoomDate) return false;
      if (zoomStatus !== 'all' && getZoomStatus(z.date, today) !== zoomStatus) return false;
      return true;
    });
  }, [zooms, zoomDate, zoomStatus, today]);

  const groupedZoomDates = useMemo(() => {
    const map = new Map();
    filteredZooms.forEach((z) => {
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
  }, [filteredZooms, today]);

  if (checking) {
    return (
      <div className="empty-state">
        <p style={{ margin: 0 }}>Đang kiểm tra phiên đăng nhập...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleDeleteExam = async (exam) => {
    if (!window.confirm(`Xóa chuyên khoa "${exam.name}"?`)) return;
    try {
      await api.deleteExam(exam.id);
      showToast('Đã xóa chuyên khoa', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Xóa thất bại', 'error');
    }
  };

  const handleTogglePin = async (z) => {
    try {
      const res = await api.togglePinZoom(z.id);
      showToast(
        res.item.isPinned ? 'Đã ghim ưu tiên lên Dashboard' : 'Đã bỏ ghim ưu tiên',
        'success'
      );
      loadAll();
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật trạng thái ghim', 'error');
    }
  };

  const handleDeleteZoom = async (z) => {
    if (!window.confirm(`Xóa buổi Zoom "${z.title}"?`)) return;
    try {
      await api.deleteZoom(z.id);
      showToast('Đã xóa lịch Zoom', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Xóa thất bại', 'error');
    }
  };

  const handleExportJSON = () => {
    const data = { exportedAt: new Date().toISOString(), exams, zooms };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thicu-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống file JSON sao lưu', 'success');
  };

  const handleLogout = () => {
    logout();
    showToast('Đã đăng xuất', 'success');
    navigate('/');
  };

  const uploadedQRCount = exams.filter((e) => e.qrMode === 'upload' && e.qrImageUrl).length;

  return (
    <section aria-labelledby="admin-heading">
      <div className="admin-topbar">
        <div>
          <h1 className="page-title" id="admin-heading" style={{ fontSize: 20 }}>
            Trang Quản trị nội dung
          </h1>
          <p className="page-desc" style={{ marginTop: 2 }}>
            Đang đăng nhập: <strong>{admin?.fullName || admin?.username}</strong> ({admin?.username})
          </p>
        </div>

        <div className="admin-subtabs" role="tablist">
          <button
            type="button"
            className={`nav-tab${tab === 'exams' ? ' is-active' : ''}`}
            onClick={() => setTab('exams')}
          >
            Chuyên khoa ({exams.length})
          </button>
          <button
            type="button"
            className={`nav-tab${tab === 'zooms' ? ' is-active' : ''}`}
            onClick={() => setTab('zooms')}
          >
            Lịch Zoom ({zooms.length})
          </button>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowPasswordModal(true)}>
            Đổi mật khẩu
          </button>
          <button type="button" className="btn btn-danger-soft btn-sm" onClick={handleLogout}>
            Đăng xuất
          </button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p style={{ margin: 0 }}>Đang tải dữ liệu từ MySQL...</p>
        </div>
      ) : tab === 'exams' ? (
        <>
          <div className="section-header">
            <div>
              <h2 className="page-title" style={{ fontSize: 18 }}>
                Quản lý danh sách chuyên khoa &amp; mã QR
              </h2>
            </div>
            <div className="header-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowImport(true)}>
                Nhập nhanh
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExportJSON}>
                Xuất JSON
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingExam(null)}>
                + Thêm chuyên khoa
              </button>
            </div>
          </div>

          <div className="stats-strip">
            <div className="stat-card">
              <div className="stat-label">Tổng số chuyên khoa</div>
              <div className="stat-value">{exams.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Số nhóm</div>
              <div className="stat-value">{groups.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">QR tự động tạo</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {exams.length - uploadedQRCount}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Ảnh QR tải lên</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {uploadedQRCount}
              </div>
            </div>
          </div>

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
                  placeholder="Tìm kiếm chuyên khoa để chỉnh sửa hoặc xóa..."
                  value={examSearch}
                  onChange={(e) => setExamSearch(e.target.value)}
                />
              </div>
              <span className="result-count">{filteredExams.length} mục</span>
            </div>
          </div>

          {filteredExams.length === 0 ? (
            <div className="empty-state">
              <h3>Chưa có chuyên khoa nào</h3>
              <p>Nhấn "+ Thêm chuyên khoa" hoặc "Nhập nhanh" để bắt đầu.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 52 }}>STT</th>
                    <th>Chuyên khoa</th>
                    <th>Mã / Nhóm</th>
                    <th>Đường dẫn thi</th>
                    <th style={{ textAlign: 'center' }}>QR</th>
                    <th style={{ width: 140 }}>Thao tác</th>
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
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {exam.code && <span className="exam-code">{exam.code}</span>}
                          {exam.groupName && <span className="badge badge-group">{exam.groupName}</span>}
                        </div>
                      </td>
                      <td>
                        <a href={exam.url} target="_blank" rel="noopener noreferrer" className="table-url-link" title={exam.url}>
                          {exam.url}
                        </a>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button type="button" className="qr-thumb-sm" onClick={() => setQrExam(exam)} title="Phóng to mã QR">
                          <QRImage exam={exam} />
                        </button>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingExam(exam)}>
                            Sửa
                          </button>
                          <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => handleDeleteExam(exam)}>
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="section-header">
            <div>
              <h2 className="page-title" style={{ fontSize: 18 }}>
                Quản lý danh mục Zoom theo ngày
              </h2>
            </div>
            <div className="header-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingZoom(null)}>
                + Thêm link Zoom
              </button>
            </div>
          </div>

          <div className="stats-strip">
            <div className="stat-card">
              <div className="stat-label">Tổng số buổi Zoom</div>
              <div className="stat-value">{zoomSummary.total}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Hôm nay ({formatDateVN(today)})</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {zoomSummary.today}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Sắp tới</div>
              <div className="stat-value" style={{ color: 'var(--zoom)' }}>
                {zoomSummary.upcoming}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Đã qua</div>
              <div className="stat-value" style={{ color: 'var(--text-muted)' }}>
                {zoomSummary.past}
              </div>
            </div>
          </div>

          <div className="toolbar-card">
            <div className="toolbar-row">
              <div className="filter-chips">
                {[
                  ['all', 'Tất cả'],
                  ['today', 'Hôm nay'],
                  ['upcoming', 'Sắp tới'],
                  ['past', 'Đã qua'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`chip${zoomStatus === key ? ' is-active' : ''}`}
                    onClick={() => setZoomStatus(key)}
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
                  value={zoomDate}
                  onChange={(e) => setZoomDate(e.target.value)}
                />
                {zoomDate && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setZoomDate('')}>
                    Bỏ lọc ngày
                  </button>
                )}
              </div>
            </div>
          </div>

          {groupedZoomDates.length === 0 ? (
            <div className="empty-state">
              <h3>Chưa có buổi Zoom nào</h3>
              <p>Nhấn "+ Thêm link Zoom" để tạo mới.</p>
            </div>
          ) : (
            groupedZoomDates.map(([date, sessions]) => {
              const st = getZoomStatus(date, today);
              return (
                <div key={date} className="zoom-date-group">
                  <div className="zoom-date-header">
                    <h3 className="zoom-date-title">{getRelativeDateLabel(date)}</h3>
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
                              <h4 className="zoom-card-title">{z.title}</h4>
                              {z.isPinned && <span className="badge badge-pin">Đã ghim</span>}
                            </div>
                            {z.note && <p className="zoom-card-note">{z.note}</p>}
                            <div className="zoom-creds-inline">
                              {z.meetingId && (
                                <span className="inline-cred-btn">
                                  ID: <strong>{z.meetingId}</strong>
                                </span>
                              )}
                              {z.passcode && (
                                <span className="inline-cred-btn">
                                  Pass: <strong>{z.passcode}</strong>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="zoom-card-actions">
                          <a href={z.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                            Mở Zoom
                          </a>
                          <button
                            type="button"
                            className={`btn ${z.isPinned ? 'btn-soft' : 'btn-outline'} btn-sm`}
                            onClick={() => handleTogglePin(z)}
                          >
                            {z.isPinned ? 'Bỏ ghim' : 'Ghim'}
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingZoom(z)}>
                            Sửa
                          </button>
                          <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => handleDeleteZoom(z)}>
                            Xóa
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      <QRLightbox exam={qrExam} onClose={() => setQrExam(null)} />

      {editingExam !== undefined && (
        <ExamFormModal
          exam={editingExam}
          onClose={() => setEditingExam(undefined)}
          onSaved={loadAll}
        />
      )}

      {editingZoom !== undefined && (
        <ZoomFormModal
          zoom={editingZoom}
          onClose={() => setEditingZoom(undefined)}
          onSaved={loadAll}
        />
      )}

      {showImport && (
        <ImportModal onClose={() => setShowImport(false)} onImported={loadAll} />
      )}

      {showPasswordModal && <PasswordModal onClose={() => setShowPasswordModal(false)} />}
    </section>
  );
}
