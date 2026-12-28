import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../api/client';
import {
  formatClockDateVN,
  formatDateVN,
  getRelativeDateLabel,
  getTodayISO,
  getZoomStatus,
} from '../utils/date';
import { BrandLogo } from '../components/BrandLogo';
import { Footer } from '../components/Footer';
import { QRImage } from '../components/QRImage';
import { QRLightbox } from '../components/QRLightbox';
import { ExamFormModal } from '../components/ExamFormModal';
import { SpecialtyFormModal } from '../components/SpecialtyFormModal';
import { SpecialtyBulkModal } from '../components/SpecialtyBulkModal';
import { ZoomFormModal } from '../components/ZoomFormModal';
import { ImportModal } from '../components/ImportModal';
import { CandidateFormModal } from '../components/CandidateFormModal';
import { CandidateImportModal } from '../components/CandidateImportModal';
import { ShiftBadge } from '../components/CandidateRosterSection';
import { getShiftRowStyle } from '../utils/shiftTheme';
import { PasswordModal } from '../components/PasswordModal';
import { Pagination } from '../components/Pagination';
import { SiteSettingsPanel } from '../components/SiteSettingsPanel';
import { useToast } from '../components/Toast';

const SECTION_META = {
  exams: {
    title: 'Quản lý Link thi & Mã QR',
    desc: 'Chọn chuyên khoa có sẵn trong danh mục, dán đường dẫn thi và đính kèm mã QR nếu có.',
    cta: '+ Thêm link thi',
  },
  specialties: {
    title: 'Danh mục Chuyên khoa',
    desc: 'Thiết lập sẵn danh sách chuyên khoa để khi thêm link thi chỉ cần chọn nhanh.',
    cta: '+ Thêm chuyên khoa',
  },
  zooms: {
    title: 'Lịch Zoom theo ngày',
    desc: 'Quản lý phòng Zoom giám sát thi và ghim ca ưu tiên hiển thị lên Dashboard.',
    cta: '+ Thêm link Zoom',
  },
  candidates: {
    title: 'Danh sách thí sinh dự thi',
    desc: 'Quản lý danh sách thí sinh theo ngày thi, tải template và upload hàng loạt từ Excel/CSV.',
    cta: '+ Thêm thí sinh',
  },
  settings: {
    title: 'Cài đặt hệ thống',
    desc: 'Cập nhật Logo & Favicon dùng chung, tên phần mềm, mô tả và thông tin bản quyền ở Footer.',
    cta: '',
  },
};

export function AdminPortalPage() {
  const { isAuthenticated, checking, admin, logout } = useAuth();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const today = getTodayISO();

  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState('exams'); // 'exams' | 'specialties' | 'zooms' | 'settings'
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [exams, setExams] = useState([]);
  const [examGroups, setExamGroups] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [zooms, setZooms] = useState([]);
  const [zoomSummary, setZoomSummary] = useState({ total: 0, today: 0, upcoming: 0, past: 0 });
  const [candidates, setCandidates] = useState([]);
  const [candidateDates, setCandidateDates] = useState([]);
  const [candidateSummary, setCandidateSummary] = useState({ total: 0, today: 0, upcoming: 0, past: 0, dateCount: 0 });
  const [loading, setLoading] = useState(true);

  const [examSearch, setExamSearch] = useState('');
  const [examGroupFilter, setExamGroupFilter] = useState('all');
  const [examPage, setExamPage] = useState(1);
  const [examPageSize, setExamPageSize] = useState(10);

  const [specSearch, setSpecSearch] = useState('');
  const [specPage, setSpecPage] = useState(1);
  const [specPageSize, setSpecPageSize] = useState(10);

  const [zoomStatus, setZoomStatus] = useState('all');
  const [zoomDate, setZoomDate] = useState('');
  const [zoomPage, setZoomPage] = useState(1);
  const [zoomPageSize, setZoomPageSize] = useState(10);

  const [candSearch, setCandSearch] = useState('');
  const [candDateFilter, setCandDateFilter] = useState('all');
  const [candSpecFilter, setCandSpecFilter] = useState('all');
  const [candPage, setCandPage] = useState(1);
  const [candPageSize, setCandPageSize] = useState(20);

  // Modals
  const [qrExam, setQrExam] = useState(null);
  const [editingExam, setEditingExam] = useState(undefined); // undefined = closed, null = new, object = edit
  const [preselectSpecId, setPreselectSpecId] = useState(null);
  const [editingSpecialty, setEditingSpecialty] = useState(undefined);
  const [showSpecBulk, setShowSpecBulk] = useState(false);
  const [editingZoom, setEditingZoom] = useState(undefined);
  const [editingCandidate, setEditingCandidate] = useState(undefined);
  const [showCandImport, setShowCandImport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [examRes, specRes, zoomRes, candRes] = await Promise.all([
        api.getExams(),
        api.getSpecialties(),
        api.getZooms({ today }),
        api.getCandidates({ today }),
      ]);
      setExams(examRes.items || []);
      setExamGroups(examRes.groups || []);
      setSpecialties(specRes.items || []);
      setZooms(zoomRes.items || []);
      setZoomSummary(zoomRes.summary || { total: 0, today: 0, upcoming: 0, past: 0 });
      setCandidates(candRes.items || []);
      setCandidateDates(candRes.dates || []);
      setCandidateSummary(candRes.summary || { total: 0, today: 0, upcoming: 0, past: 0, dateCount: 0 });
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
    return exams.filter((e) => {
      if (examGroupFilter !== 'all' && e.groupName !== examGroupFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q) ||
        e.groupName.toLowerCase().includes(q) ||
        e.url.toLowerCase().includes(q) ||
        e.note.toLowerCase().includes(q)
      );
    });
  }, [exams, examSearch, examGroupFilter]);

  const filteredSpecialties = useMemo(() => {
    const q = specSearch.trim().toLowerCase();
    if (!q) return specialties;
    return specialties.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q)
    );
  }, [specialties, specSearch]);

  const filteredZooms = useMemo(() => {
    return zooms.filter((z) => {
      if (zoomDate && z.date !== zoomDate) return false;
      if (zoomStatus !== 'all' && getZoomStatus(z.date, today) !== zoomStatus) return false;
      return true;
    });
  }, [zooms, zoomDate, zoomStatus, today]);

  // Reset pagination when search/filters change
  useEffect(() => {
    setExamPage(1);
  }, [examSearch, examGroupFilter]);

  useEffect(() => {
    setSpecPage(1);
  }, [specSearch]);

  useEffect(() => {
    setZoomPage(1);
  }, [zoomStatus, zoomDate]);

  useEffect(() => {
    setCandPage(1);
  }, [candSearch, candDateFilter, candSpecFilter]);

  const candidateSpecialtyOptions = useMemo(() => {
    const map = new Map();
    candidates.forEach((c) => {
      if (candDateFilter !== 'all' && c.examDate !== candDateFilter) return;
      if (!c.specialtyName) return;
      map.set(c.specialtyName, (map.get(c.specialtyName) || 0) + 1);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'vi'));
  }, [candidates, candDateFilter]);

  const filteredCandidates = useMemo(() => {
    const q = candSearch.trim().toLowerCase();
    return candidates.filter((c) => {
      if (candDateFilter !== 'all' && c.examDate !== candDateFilter) return false;
      if (candSpecFilter !== 'all' && c.specialtyName !== candSpecFilter) return false;
      if (!q) return true;
      return (
        c.employeeCode.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.specialtyName.toLowerCase().includes(q) ||
        c.examShift.toLowerCase().includes(q)
      );
    });
  }, [candidates, candDateFilter, candSpecFilter, candSearch]);

  const safeCandPage = Math.min(candPage, Math.max(1, Math.ceil(filteredCandidates.length / candPageSize)));
  const pagedCandidates = useMemo(() => {
    const start = (safeCandPage - 1) * candPageSize;
    return filteredCandidates.slice(start, start + candPageSize);
  }, [filteredCandidates, safeCandPage, candPageSize]);

  // Clamp pages if items are deleted on last page
  const safeExamPage = Math.min(examPage, Math.max(1, Math.ceil(filteredExams.length / examPageSize)));
  const pagedExams = useMemo(() => {
    const start = (safeExamPage - 1) * examPageSize;
    return filteredExams.slice(start, start + examPageSize);
  }, [filteredExams, safeExamPage, examPageSize]);

  const safeSpecPage = Math.min(specPage, Math.max(1, Math.ceil(filteredSpecialties.length / specPageSize)));
  const pagedSpecialties = useMemo(() => {
    const start = (safeSpecPage - 1) * specPageSize;
    return filteredSpecialties.slice(start, start + specPageSize);
  }, [filteredSpecialties, safeSpecPage, specPageSize]);

  const sortedFilteredZooms = useMemo(() => {
    const rank = (d) => (d === today ? 0 : d > today ? 1 : 2);
    return [...filteredZooms].sort((a, b) => {
      const ra = rank(a.date);
      const rb = rank(b.date);
      if (ra !== rb) return ra - rb;
      const dateCmp = ra === 2 ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  }, [filteredZooms, today]);

  const safeZoomPage = Math.min(zoomPage, Math.max(1, Math.ceil(sortedFilteredZooms.length / zoomPageSize)));
  const pagedZooms = useMemo(() => {
    const start = (safeZoomPage - 1) * zoomPageSize;
    return sortedFilteredZooms.slice(start, start + zoomPageSize);
  }, [sortedFilteredZooms, safeZoomPage, zoomPageSize]);

  const groupedZoomDates = useMemo(() => {
    const map = new Map();
    pagedZooms.forEach((z) => {
      if (!map.has(z.date)) map.set(z.date, []);
      map.get(z.date).push(z);
    });
    return Array.from(map.entries());
  }, [pagedZooms]);

  if (checking) {
    return (
      <div className="admin-loading-screen">
        <div className="empty-state">
          <p style={{ margin: 0 }}>Đang kiểm tra phiên đăng nhập...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSidebarOpen(false);
  };

  const openNewExam = (specId = null) => {
    setPreselectSpecId(specId);
    setEditingExam(null);
  };

  const handlePrimaryAction = () => {
    if (tab === 'exams') openNewExam(null);
    else if (tab === 'specialties') setEditingSpecialty(null);
    else if (tab === 'candidates') setEditingCandidate(null);
    else if (tab === 'zooms') setEditingZoom(null);
  };

  const handleDeleteCandidate = async (cand) => {
    if (!window.confirm(`Xóa thí sinh "${cand.fullName}" (${cand.employeeCode})?`)) return;
    try {
      await api.deleteCandidate(cand.id);
      showToast('Đã xóa thí sinh', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Xóa thất bại', 'error');
    }
  };

  const handleDeleteCandidatesByDate = async (date) => {
    if (!date || date === 'all') return;
    if (!window.confirm(`Xóa TOÀN BỘ danh sách thí sinh thi ngày ${formatDateVN(date)}?`)) return;
    try {
      const res = await api.deleteCandidatesByDate(date);
      showToast(`Đã xóa ${res.deleted} thí sinh ngày ${formatDateVN(date)}`, 'success');
      setCandDateFilter('all');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Xóa theo ngày thất bại', 'error');
    }
  };

  const handleDeleteExam = async (exam) => {
    if (!window.confirm(`Xóa link thi của "${exam.name}"?`)) return;
    try {
      await api.deleteExam(exam.id);
      showToast('Đã xóa link thi', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Xóa thất bại', 'error');
    }
  };

  const handleDeleteSpecialty = async (spec) => {
    const extra =
      spec.examCount > 0
        ? `\nLưu ý: ${spec.examCount} link thi đang dùng chuyên khoa này vẫn sẽ được giữ nguyên.`
        : '';
    if (!window.confirm(`Xóa "${spec.name}" khỏi Danh mục chuyên khoa?${extra}`)) return;
    try {
      await api.deleteSpecialty(spec.id);
      showToast('Đã xóa chuyên khoa khỏi danh mục', 'success');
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
    const data = { exportedAt: new Date().toISOString(), specialties, exams, zooms };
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
    navigate('/admin/login', { replace: true });
  };

  const uploadedQRCount = exams.filter((e) => e.qrMode === 'upload' && e.qrImageUrl).length;
  const specWithExamCount = specialties.filter((s) => s.examCount > 0).length;
  const currentMeta = SECTION_META[tab];
  const adminInitials = (admin?.fullName || admin?.username || 'A')
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="admin-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label="Menu quản trị">
        <div className="admin-sidebar-brand">
          <Link to="/admin" className="brand">
            <BrandLogo logoUrl={settings.logoUrl} alt={settings.appName} />
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">{settings.appName}</div>
              <div className="brand-subtitle">Bảng điều khiển Admin</div>
            </div>
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="admin-nav">
          <div className="admin-nav-label">Quản lý nội dung</div>

          <button
            type="button"
            className={`admin-nav-item${tab === 'exams' ? ' is-active' : ''}`}
            onClick={() => switchTab('exams')}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </span>
            <span className="admin-nav-text">Link thi &amp; Mã QR</span>
            <span className="admin-nav-count">{exams.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${tab === 'specialties' ? ' is-active' : ''}`}
            onClick={() => switchTab('specialties')}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span className="admin-nav-text">Danh mục Chuyên khoa</span>
            <span className="admin-nav-count">{specialties.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${tab === 'candidates' ? ' is-active' : ''}`}
            onClick={() => switchTab('candidates')}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <span className="admin-nav-text">Danh sách thí sinh</span>
            <span className="admin-nav-count">{candidates.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${tab === 'zooms' ? ' is-active' : ''}`}
            onClick={() => switchTab('zooms')}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </span>
            <span className="admin-nav-text">Lịch Zoom theo ngày</span>
            <span className="admin-nav-count">{zooms.length}</span>
          </button>

          <div className="admin-nav-divider" />
          <div className="admin-nav-label">Hệ thống</div>

          <button
            type="button"
            className={`admin-nav-item${tab === 'settings' ? ' is-active' : ''}`}
            onClick={() => switchTab('settings')}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </span>
            <span className="admin-nav-text">Cài đặt hệ thống</span>
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-nav-item"
            onClick={() => setSidebarOpen(false)}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </span>
            <span className="admin-nav-text">Mở trang công khai</span>
          </a>

          <button
            type="button"
            className="admin-nav-item"
            onClick={() => {
              setSidebarOpen(false);
              setShowPasswordModal(true);
            }}
          >
            <span className="admin-nav-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <span className="admin-nav-text">Đổi mật khẩu</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-card">
            <div className="admin-avatar">{adminInitials || 'AD'}</div>
            <div className="admin-user-meta">
              <div className="admin-user-name">{admin?.fullName || admin?.username}</div>
              <div className="admin-user-role">@{admin?.username}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger-soft btn-sm"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleLogout}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="admin-main">
        {/* Sticky Top Header */}
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu quản trị"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="admin-header-titles">
              <h1 className="admin-header-title">{currentMeta.title}</h1>
              <p className="admin-header-desc">{currentMeta.desc}</p>
            </div>
          </div>

          <div className="admin-header-right">
            <div className="header-date admin-header-date" aria-label="Thời gian hiện tại">
              <span className="header-clock-text">{formatClockDateVN(now)}</span>
            </div>
            {currentMeta.cta && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handlePrimaryAction}
              >
                {currentMeta.cta}
              </button>
            )}
          </div>
        </header>

        {/* Workspace Content */}
        <main className="admin-content">
          {tab === 'settings' ? (
            <SiteSettingsPanel />
          ) : loading ? (
            <div className="empty-state">
              <p style={{ margin: 0 }}>Đang tải dữ liệu từ cơ sở dữ liệu...</p>
            </div>
          ) : tab === 'exams' ? (
            <>
              <div className="stats-strip">
                <div className="stat-card">
                  <div className="stat-label">Tổng link thi</div>
                  <div className="stat-value">{exams.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Danh mục chuyên khoa</div>
                  <div className="stat-value" style={{ color: 'var(--primary)' }}>
                    {specialties.length}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">QR tự động tạo</div>
                  <div className="stat-value">{exams.length - uploadedQRCount}</div>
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
                      placeholder="Tìm link thi theo tên chuyên khoa, mã khoa, URL..."
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                    />
                  </div>
                  <div className="toolbar-right">
                    <span className="result-count">{filteredExams.length} link thi</span>
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowImport(true)}>
                      Import hàng loạt
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleExportJSON}>
                      Xuất JSON
                    </button>
                  </div>
                </div>

                {examGroups.length > 0 && (
                  <div className="filter-chips">
                    <button
                      type="button"
                      className={`chip${examGroupFilter === 'all' ? ' is-active' : ''}`}
                      onClick={() => setExamGroupFilter('all')}
                    >
                      Tất cả ({exams.length})
                    </button>
                    {examGroups.map((g) => (
                      <button
                        key={g.name}
                        type="button"
                        className={`chip${examGroupFilter === g.name ? ' is-active' : ''}`}
                        onClick={() => setExamGroupFilter(g.name)}
                      >
                        {g.name} ({g.count})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredExams.length === 0 ? (
                <div className="empty-state">
                  <h3>Chưa có link thi nào</h3>
                  <p>Nhấn &quot;+ Thêm link thi&quot;, chọn chuyên khoa từ danh mục và dán URL bài thi.</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => openNewExam(null)}>
                    + Thêm link thi ngay
                  </button>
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
                        <th style={{ textAlign: 'center', width: 78 }}>QR</th>
                        <th style={{ width: 138 }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedExams.map((exam, idx) => (
                        <tr key={exam.id}>
                          <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                            {(safeExamPage - 1) * examPageSize + idx + 1}
                          </td>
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
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  setPreselectSpecId(null);
                                  setEditingExam(exam);
                                }}
                              >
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
                  <Pagination
                    totalItems={filteredExams.length}
                    page={safeExamPage}
                    pageSize={examPageSize}
                    onPageChange={setExamPage}
                    onPageSizeChange={setExamPageSize}
                    itemLabel="link thi"
                  />
                </div>
              )}
            </>
          ) : tab === 'specialties' ? (
            <>
              <div className="stats-strip">
                <div className="stat-card">
                  <div className="stat-label">Tổng chuyên khoa</div>
                  <div className="stat-value">{specialties.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Đã có link thi</div>
                  <div className="stat-value" style={{ color: 'var(--success)' }}>
                    {specWithExamCount}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Chưa có link thi</div>
                  <div className="stat-value" style={{ color: 'var(--warning)' }}>
                    {specialties.length - specWithExamCount}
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
                      placeholder="Tìm theo mã chuyên khoa hoặc tên chuyên khoa..."
                      value={specSearch}
                      onChange={(e) => setSpecSearch(e.target.value)}
                    />
                  </div>
                  <div className="toolbar-right">
                    <span className="result-count">{filteredSpecialties.length} chuyên khoa</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowSpecBulk(true)}>
                      Nhập nhanh danh mục
                    </button>
                  </div>
                </div>
              </div>

              {filteredSpecialties.length === 0 ? (
                <div className="empty-state">
                  <h3>Danh mục chuyên khoa đang trống</h3>
                  <p>Thêm sẵn Mã &amp; Tên chuyên khoa để khi tạo link thi chỉ cần chọn và dán URL.</p>
                  <div style={{ display: 'inline-flex', gap: 8 }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingSpecialty(null)}>
                      + Thêm chuyên khoa
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowSpecBulk(true)}>
                      Nhập nhanh nhiều dòng
                    </button>
                  </div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: 52 }}>STT</th>
                        <th style={{ width: 170 }}>Mã chuyên khoa</th>
                        <th>Tên chuyên khoa</th>
                        <th style={{ width: 130 }}>Link thi</th>
                        <th style={{ width: 225 }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedSpecialties.map((spec, idx) => (
                        <tr key={spec.id}>
                          <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                            {(safeSpecPage - 1) * specPageSize + idx + 1}
                          </td>
                          <td>
                            {spec.code ? (
                              <span className="exam-code">{spec.code}</span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>—</span>
                            )}
                          </td>
                          <td>
                            <div className="table-name">{spec.name}</div>
                          </td>
                          <td>
                            {spec.examCount > 0 ? (
                              <span className="badge badge-today">{spec.examCount} link thi</span>
                            ) : (
                              <span className="badge badge-past">Chưa có link</span>
                            )}
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => openNewExam(spec.id)}
                                title="Thêm nhanh link thi cho chuyên khoa này"
                              >
                                + Link thi
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setEditingSpecialty(spec)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => handleDeleteSpecialty(spec)}
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    totalItems={filteredSpecialties.length}
                    page={safeSpecPage}
                    pageSize={specPageSize}
                    onPageChange={setSpecPage}
                    onPageSizeChange={setSpecPageSize}
                    itemLabel="chuyên khoa"
                  />
                </div>
              )}
            </>
          ) : tab === 'candidates' ? (
            <>
              <div className="stats-strip">
                <div className="stat-card">
                  <div className="stat-label">Tổng số thí sinh</div>
                  <div className="stat-value">{candidateSummary.total}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Thi hôm nay ({formatDateVN(today)})</div>
                  <div className="stat-value" style={{ color: 'var(--success)' }}>
                    {candidateSummary.today}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Lịch sắp tới</div>
                  <div className="stat-value" style={{ color: '#190072' }}>
                    {candidateSummary.upcoming}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Số ngày thi</div>
                  <div className="stat-value">{candidateSummary.dateCount}</div>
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
                      placeholder="Tìm Mã NV, Họ tên, Email, Khoa/phòng, Chuyên khoa, Ca thi..."
                      value={candSearch}
                      onChange={(e) => setCandSearch(e.target.value)}
                    />
                  </div>
                  <div className="toolbar-right">
                    {candidateSpecialtyOptions.length > 0 && (
                      <select
                        className="form-control roster-filter-select"
                        value={candSpecFilter}
                        onChange={(e) => setCandSpecFilter(e.target.value)}
                      >
                        <option value="all">Tất cả chuyên khoa</option>
                        {candidateSpecialtyOptions.map(([name, count]) => (
                          <option key={name} value={name}>
                            {name} ({count})
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => setShowCandImport(true)}
                    >
                      Import hàng loạt (Template)
                    </button>
                    {candDateFilter !== 'all' && (
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => handleDeleteCandidatesByDate(candDateFilter)}
                      >
                        Xóa ngày {formatDateVN(candDateFilter)}
                      </button>
                    )}
                  </div>
                </div>

                {candidateDates.length > 0 && (
                  <div className="filter-chips">
                    <button
                      type="button"
                      className={`chip${candDateFilter === 'all' ? ' is-active' : ''}`}
                      onClick={() => {
                        setCandDateFilter('all');
                        setCandSpecFilter('all');
                      }}
                    >
                      Tất cả ngày ({candidates.length})
                    </button>
                    {candidateDates.map((d) => (
                      <button
                        key={d.date}
                        type="button"
                        className={`chip${candDateFilter === d.date ? ' is-active' : ''}`}
                        onClick={() => {
                          setCandDateFilter(d.date);
                          setCandSpecFilter('all');
                        }}
                      >
                        {d.date === today ? `Hôm nay • ${formatDateVN(d.date)}` : getRelativeDateLabel(d.date)} ({d.count})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredCandidates.length === 0 ? (
                <div className="empty-state">
                  <h3>Chưa có danh sách thí sinh nào</h3>
                  <p>Tải file template Excel (.csv) hoặc upload danh sách thí sinh hàng loạt theo ngày.</p>
                  <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCandImport(true)}>
                      Import hàng loạt (Template)
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingCandidate(null)}>
                      + Thêm thí sinh
                    </button>
                  </div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: 52 }}>STT</th>
                        <th style={{ width: 115 }}>Mã NV</th>
                        <th>Họ tên</th>
                        <th>Email</th>
                        <th>Khoa/phòng</th>
                        <th>Chuyên khoa đăng ký</th>
                        <th style={{ width: 110 }}>Ngày thi</th>
                        <th>Ca thi</th>
                        <th style={{ width: 132 }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedCandidates.map((cand, idx) => (
                        <tr
                          key={cand.id}
                          className={cand.examShift ? 'shift-row' : undefined}
                          style={getShiftRowStyle(cand.examShift)}
                        >
                          <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                            {(safeCandPage - 1) * candPageSize + idx + 1}
                          </td>
                          <td>
                            <span className="exam-code">{cand.employeeCode}</span>
                          </td>
                          <td>
                            <div className="table-name">{cand.fullName}</div>
                          </td>
                          <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                            {cand.email || '—'}
                          </td>
                          <td>{cand.department || '—'}</td>
                          <td>
                            <span className="badge badge-group">{cand.specialtyName}</span>
                          </td>
                          <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {formatDateVN(cand.examDate)}
                          </td>
                          <td>
                            <ShiftBadge shift={cand.examShift} />
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setEditingCandidate(cand)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-soft btn-sm"
                                onClick={() => handleDeleteCandidate(cand)}
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    totalItems={filteredCandidates.length}
                    page={safeCandPage}
                    pageSize={candPageSize}
                    onPageChange={setCandPage}
                    onPageSizeChange={setCandPageSize}
                    itemLabel="thí sinh"
                  />
                </div>
              )}
            </>
          ) : (
            <>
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
                  <p>Nhấn &quot;+ Thêm link Zoom&quot; để tạo lịch phòng thi.</p>
                </div>
              ) : (
                <>
                  {groupedZoomDates.map(([date, sessions]) => {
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
                  })}
                  <div className="pagination-card">
                    <Pagination
                      totalItems={sortedFilteredZooms.length}
                      page={safeZoomPage}
                      pageSize={zoomPageSize}
                      onPageChange={setZoomPage}
                      onPageSizeChange={setZoomPageSize}
                      itemLabel="buổi Zoom"
                    />
                  </div>
                </>
              )}
            </>
          )}
        </main>
        <Footer compact />
      </div>

      {/* Modals */}
      <QRLightbox exam={qrExam} onClose={() => setQrExam(null)} />

      {editingExam !== undefined && (
        <ExamFormModal
          exam={editingExam}
          specialties={specialties}
          preselectedSpecialtyId={preselectSpecId}
          onClose={() => {
            setEditingExam(undefined);
            setPreselectSpecId(null);
          }}
          onSaved={loadAll}
          onSpecialtyCreated={(created) => {
            setSpecialties((prev) => [...prev, created]);
          }}
          onOpenBulkImport={() => setShowImport(true)}
        />
      )}

      {editingSpecialty !== undefined && (
        <SpecialtyFormModal
          specialty={editingSpecialty}
          onClose={() => setEditingSpecialty(undefined)}
          onSaved={loadAll}
        />
      )}

      {showSpecBulk && (
        <SpecialtyBulkModal
          onClose={() => setShowSpecBulk(false)}
          onImported={loadAll}
        />
      )}

      {editingZoom !== undefined && (
        <ZoomFormModal
          zoom={editingZoom}
          onClose={() => setEditingZoom(undefined)}
          onSaved={loadAll}
        />
      )}

      {editingCandidate !== undefined && (
        <CandidateFormModal
          candidate={editingCandidate}
          specialties={specialties}
          onClose={() => setEditingCandidate(undefined)}
          onSaved={loadAll}
          onOpenBulkImport={() => setShowCandImport(true)}
        />
      )}

      {showCandImport && (
        <CandidateImportModal
          specialties={specialties}
          onClose={() => setShowCandImport(false)}
          onImported={loadAll}
        />
      )}

      {showImport && (
        <ImportModal
          specialties={specialties}
          onClose={() => setShowImport(false)}
          onImported={loadAll}
        />
      )}

      {showPasswordModal && <PasswordModal onClose={() => setShowPasswordModal(false)} />}
    </div>
  );
}
