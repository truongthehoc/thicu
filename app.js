(() => {
  'use strict';

  const STORAGE_KEYS = {
    exams: 'thicu_exams_v1',
    zooms: 'thicu_zooms_v1',
    layout: 'thicu_layout_v1',
  };

  // --- Date helpers (local timezone) ---
  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(baseISO, days) {
    const [y, m, d] = baseISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function formatDateVN(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function getWeekdayVN(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const names = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return names[dt.getDay()];
  }

  function getRelativeDateLabel(iso) {
    const today = getTodayISO();
    const tomorrow = addDaysISO(today, 1);
    const yesterday = addDaysISO(today, -1);
    if (iso === today) return `Hôm nay • ${formatDateVN(iso)}`;
    if (iso === tomorrow) return `Ngày mai • ${formatDateVN(iso)}`;
    if (iso === yesterday) return `Hôm qua • ${formatDateVN(iso)}`;
    return `${getWeekdayVN(iso)} • ${formatDateVN(iso)}`;
  }

  function getZoomStatus(iso) {
    const today = getTodayISO();
    if (iso === today) return 'today';
    if (iso > today) return 'upcoming';
    return 'past';
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    const trimmed = String(url ?? '').trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
    return '';
  }

  // --- QR generation (uses vendor/qrcode.js) ---
  const qrCache = new Map();

  function generateQRDataURL(text, cellSize = 8, margin = 4) {
    const key = `${text}|${cellSize}|${margin}`;
    if (qrCache.has(key)) return qrCache.get(key);
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(text || 'https://example.com', 'Byte');
      qr.make();
      const dataUrl = qr.createDataURL(cellSize, margin);
      qrCache.set(key, dataUrl);
      return dataUrl;
    } catch (err) {
      console.error('QR generation failed:', err);
      return '';
    }
  }

  function getExamQR(exam, large = false) {
    if (exam.qrMode === 'upload' && exam.qrImage) {
      return exam.qrImage;
    }
    return generateQRDataURL(exam.url, large ? 10 : 6, large ? 4 : 3);
  }

  // --- Default Demo Data ---
  function createDefaultExams() {
    return [
      {
        id: 'ex_1',
        code: 'CK-NOI01',
        name: 'Nội khoa tổng quát',
        group: 'Nội khoa',
        url: 'https://exam.congty.vn/thi/noi-khoa-tong-quat',
        note: 'Ca sáng 08:30 - 10:00 • Thời gian làm bài 90 phút',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_2',
        code: 'CK-TIM02',
        name: 'Tim mạch can thiệp',
        group: 'Nội khoa',
        url: 'https://exam.congty.vn/thi/tim-mach-can-thiep',
        note: 'Ca sáng 08:30 - 10:00 • Đề trắc nghiệm + tình huống',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_3',
        code: 'CK-NG01',
        name: 'Ngoại khoa tổng quát',
        group: 'Ngoại khoa',
        url: 'https://exam.congty.vn/thi/ngoai-khoa-tong-quat',
        note: 'Ca sáng 09:00 - 10:30 • Phòng thi số 02',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_4',
        code: 'CK-CTCH',
        name: 'Chấn thương chỉnh hình',
        group: 'Ngoại khoa',
        url: 'https://exam.congty.vn/thi/chan-thuong-chinh-hinh',
        note: 'Ca chiều 13:30 - 15:00 • Phòng thi số 03',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_5',
        code: 'CK-NHI01',
        name: 'Nhi khoa',
        group: 'Sản - Nhi',
        url: 'https://exam.congty.vn/thi/nhi-khoa',
        note: 'Ca chiều 13:30 - 15:00 • Thí sinh mang theo thẻ dự thi',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_6',
        code: 'CK-SAN01',
        name: 'Sản phụ khoa',
        group: 'Sản - Nhi',
        url: 'https://exam.congty.vn/thi/san-phu-khoa',
        note: 'Ca chiều 14:00 - 15:30 • Phòng thi số 04',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_7',
        code: 'CK-DALIEU',
        name: 'Da liễu',
        group: 'Chuyên khoa lẻ',
        url: 'https://exam.congty.vn/thi/da-lieu',
        note: 'Ca sáng 10:30 - 11:30 • Có câu hỏi hình ảnh',
        qrMode: 'auto',
        qrImage: '',
      },
      {
        id: 'ex_8',
        code: 'CK-CDHA',
        name: 'Chẩn đoán hình ảnh',
        group: 'Cận lâm sàng',
        url: 'https://exam.congty.vn/thi/chan-doan-hinh-anh',
        note: 'Ca chiều 15:30 - 16:45 • Khuyến nghị mở trên laptop/tablet',
        qrMode: 'auto',
        qrImage: '',
      },
    ];
  }

  function createDefaultZooms() {
    const today = getTodayISO();
    return [
      {
        id: 'zm_today_1',
        date: today,
        start: '08:00',
        end: '11:30',
        title: 'Phòng Zoom Giám sát thi — Ca Sáng (Nội & Ngoại)',
        url: 'https://zoom.us/j/84219034421',
        meetingId: '842 1903 4421',
        passcode: '202688',
        note: 'Thí sinh đăng nhập trước 15 phút, bật camera liên tục và đổi tên: [Mã CK] - [Họ tên].',
        pinned: false,
      },
      {
        id: 'zm_today_2',
        date: today,
        start: '13:15',
        end: '16:45',
        title: 'Phòng Zoom Giám sát thi — Ca Chiều (Sản - Nhi & Cận lâm sàng)',
        url: 'https://zoom.us/j/89544120073',
        meetingId: '895 4412 0073',
        passcode: '668899',
        note: 'Hỗ trợ kỹ thuật trực tiếp trong phòng chờ Breakout Room số 1.',
        pinned: false,
      },
      {
        id: 'zm_next_1',
        date: addDaysISO(today, 1),
        start: '08:15',
        end: '11:00',
        title: 'Phòng Zoom Ngày 2 — Thi thực hành & Vấn đáp',
        url: 'https://zoom.us/j/91300487215',
        meetingId: '913 0048 7215',
        passcode: '123456',
        note: 'Chia phòng theo chuyên khoa sau khi điểm danh xong.',
        pinned: false,
      },
      {
        id: 'zm_next_2',
        date: addDaysISO(today, 3),
        start: '14:00',
        end: '16:00',
        title: 'Phòng Zoom Tổng kết & Giải đáp sau kỳ thi',
        url: 'https://zoom.us/j/94722105638',
        meetingId: '947 2210 5638',
        passcode: '998877',
        note: 'Dành cho thí sinh và hội đồng chấm thi.',
        pinned: false,
      },
      {
        id: 'zm_prev_1',
        date: addDaysISO(today, -1),
        start: '19:30',
        end: '20:30',
        title: 'Hướng dẫn quy chế thi & Kiểm tra thiết bị',
        url: 'https://zoom.us/j/80155239840',
        meetingId: '801 5523 9840',
        passcode: '001122',
        note: 'Buổi tập huấn trước ngày thi chính thức.',
        pinned: false,
      },
    ];
  }

  // --- State ---
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  const state = {
    view: 'dashboard',
    exams: loadJSON(STORAGE_KEYS.exams, createDefaultExams()),
    zooms: loadJSON(STORAGE_KEYS.zooms, createDefaultZooms()),
    layout: localStorage.getItem(STORAGE_KEYS.layout) || 'grid',
    dashboardSearch: '',
    dashboardGroup: 'all',
    manageSearch: '',
    zoomFilterStatus: 'all',
    zoomFilterDate: '',
    activeHeroZoomId: null,
    qrUploadData: '',
    qrMode: 'auto',
    currentModalExam: null,
  };

  function saveExams() {
    try {
      localStorage.setItem(STORAGE_KEYS.exams, JSON.stringify(state.exams));
    } catch {
      showToast('Bộ nhớ trình duyệt đã đầy. Hãy giảm dung lượng ảnh QR tải lên.', 'error');
    }
  }

  function saveZooms() {
    try {
      localStorage.setItem(STORAGE_KEYS.zooms, JSON.stringify(state.zooms));
    } catch {
      showToast('Không thể lưu lịch Zoom vào trình duyệt.', 'error');
    }
  }

  // --- Toast ---
  function showToast(message, type = 'default') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast${type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, 2400);
  }

  async function copyText(text, label = 'Đã sao chép') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label, 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(label, 'success');
    }
  }

  // --- Navigation ---
  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `view-${viewName}`);
    });
    window.location.hash = viewName;
    renderAll();
  }

  // --- Modal Helpers ---
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('is-open');
    if (!document.querySelector('.modal-backdrop.is-open')) {
      document.body.style.overflow = '';
    }
  }

  // --- Zoom Priority Logic ---
  function sortZooms(list) {
    return [...list].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.start || '').localeCompare(b.start || '');
    });
  }

  function getPriorityZoomSelection() {
    const today = getTodayISO();
    const todayList = sortZooms(state.zooms.filter((z) => z.date === today));
    const pinnedAny = state.zooms.find((z) => z.pinned);
    const upcomingList = sortZooms(state.zooms.filter((z) => z.date > today));

    let heroList = [];
    let mode = 'empty'; // 'today' | 'pinned' | 'upcoming' | 'empty'

    if (pinnedAny) {
      mode = 'pinned';
      heroList = todayList.some((z) => z.id === pinnedAny.id)
        ? [pinnedAny, ...todayList.filter((z) => z.id !== pinnedAny.id)]
        : [pinnedAny, ...todayList];
    } else if (todayList.length > 0) {
      mode = 'today';
      heroList = todayList;
    } else if (upcomingList.length > 0) {
      mode = 'upcoming';
      const nextDate = upcomingList[0].date;
      heroList = upcomingList.filter((z) => z.date === nextDate);
    }

    let active = heroList.find((z) => z.id === state.activeHeroZoomId) || heroList[0] || null;
    return { active, heroList, mode };
  }

  // --- Render Functions ---
  function renderHeaderMeta() {
    const today = getTodayISO();
    document.getElementById('today-label').textContent = `${getWeekdayVN(today)}, ${formatDateVN(today)}`;
    document.getElementById('nav-exam-count').textContent = state.exams.length;
    const todayZoomCount = state.zooms.filter((z) => z.date === today).length;
    const zoomBadge = document.getElementById('nav-zoom-count');
    zoomBadge.textContent = todayZoomCount > 0 ? todayZoomCount : state.zooms.length;
    zoomBadge.title = todayZoomCount > 0 ? `${todayZoomCount} ca Zoom hôm nay` : 'Tổng số lịch Zoom';
  }

  function renderZoomHero() {
    const container = document.getElementById('zoom-hero-container');
    const { active, heroList, mode } = getPriorityZoomSelection();

    if (!active) {
      container.innerHTML = `
        <div class="zoom-hero is-empty">
          <div class="zoom-hero-top">
            <div>
              <div class="zoom-hero-meta">
                <span class="hero-tag">Chưa có lịch Zoom hôm nay</span>
              </div>
              <h2 class="zoom-hero-title">Chưa cấu hình link phòng Zoom</h2>
              <p class="zoom-hero-note">Hãy thêm lịch Zoom theo ngày để Dashboard tự động ưu tiên hiển thị link của ngày hôm nay.</p>
            </div>
            <div class="zoom-hero-actions">
              <button type="button" class="btn btn-primary" id="hero-add-zoom-btn">Thêm link Zoom</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('hero-add-zoom-btn')?.addEventListener('click', () => openZoomModal());
      return;
    }

    const isToday = active.date === getTodayISO();
    const tagText = active.pinned
      ? 'Đang ghim ưu tiên'
      : isToday
        ? 'Link Zoom hôm nay'
        : 'Buổi Zoom sắp tới';

    const switcherHtml =
      heroList.length > 1
        ? `
          <div class="zoom-switcher">
            <span class="zoom-switcher-label">${mode === 'upcoming' ? 'Các ca sắp tới:' : 'Ca hôm nay:'}</span>
            ${heroList
              .map(
                (z) => `
                <button type="button" class="zoom-switch-btn ${z.id === active.id ? 'is-active' : ''}" data-hero-zoom-id="${escapeHtml(z.id)}">
                  <span>${escapeHtml(z.start || '--:--')}</span>
                  <span>${escapeHtml(z.date !== getTodayISO() ? formatDateVN(z.date) : z.title.slice(0, 26) + (z.title.length > 26 ? '…' : ''))}</span>
                </button>
              `
              )
              .join('')}
          </div>
        `
        : '';

    container.innerHTML = `
      <div class="zoom-hero">
        <div class="zoom-hero-top">
          <div style="min-width: 0; flex: 1;">
            <div class="zoom-hero-meta">
              <span class="hero-tag">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polygon points="23 7 16 12 23 17 23 7"></polygon>
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                </svg>
                ${escapeHtml(tagText)}
              </span>
              <span class="hero-tag">${escapeHtml(getRelativeDateLabel(active.date))}</span>
              <span class="hero-tag">${escapeHtml(active.start || '--:--')} – ${escapeHtml(active.end || '--:--')}</span>
            </div>
            <h2 class="zoom-hero-title">${escapeHtml(active.title)}</h2>
            ${active.note ? `<p class="zoom-hero-note">${escapeHtml(active.note)}</p>` : ''}
          </div>

          <div class="zoom-hero-actions">
            <a href="${escapeHtml(safeUrl(active.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-white" id="hero-join-zoom-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="23 7 16 12 23 17 23 7"></polygon>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
              </svg>
              <span>Vào phòng Zoom</span>
            </a>
            <button type="button" class="btn btn-ghost-light" id="hero-view-all-zoom-btn">Lịch Zoom</button>
          </div>
        </div>

        <div class="zoom-hero-creds">
          ${
            active.meetingId
              ? `<button type="button" class="cred-chip" data-copy="${escapeHtml(active.meetingId)}" data-copy-label="Đã sao chép Meeting ID">
                  <span class="cred-label">Meeting ID</span>
                  <span class="cred-value">${escapeHtml(active.meetingId)}</span>
                </button>`
              : ''
          }
          ${
            active.passcode
              ? `<button type="button" class="cred-chip" data-copy="${escapeHtml(active.passcode)}" data-copy-label="Đã sao chép Passcode">
                  <span class="cred-label">Passcode</span>
                  <span class="cred-value">${escapeHtml(active.passcode)}</span>
                </button>`
              : ''
          }
          <button type="button" class="cred-chip" data-copy="${escapeHtml(safeUrl(active.url))}" data-copy-label="Đã sao chép link Zoom">
            <span class="cred-label">Sao chép URL</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
          </button>
        </div>

        ${switcherHtml}
      </div>
    `;

    document.getElementById('hero-view-all-zoom-btn')?.addEventListener('click', () => switchView('zoom'));
    container.querySelectorAll('[data-hero-zoom-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeHeroZoomId = btn.dataset.heroZoomId;
        renderZoomHero();
      });
    });
    container.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel));
    });
  }

  function getExamGroups() {
    const set = new Set();
    state.exams.forEach((e) => {
      if (e.group && e.group.trim()) set.add(e.group.trim());
    });
    return Array.from(set);
  }

  function getFilteredDashboardExams() {
    const q = state.dashboardSearch.trim().toLowerCase();
    return state.exams.filter((exam) => {
      if (state.dashboardGroup !== 'all' && (exam.group || '') !== state.dashboardGroup) {
        return false;
      }
      if (!q) return true;
      return (
        (exam.name || '').toLowerCase().includes(q) ||
        (exam.code || '').toLowerCase().includes(q) ||
        (exam.group || '').toLowerCase().includes(q) ||
        (exam.url || '').toLowerCase().includes(q) ||
        (exam.note || '').toLowerCase().includes(q)
      );
    });
  }

  function renderDashboardGroupChips() {
    const wrap = document.getElementById('dashboard-group-chips');
    const groups = getExamGroups();
    if (groups.length === 0) {
      wrap.innerHTML = '';
      return;
    }
    wrap.innerHTML = [
      `<button type="button" class="chip ${state.dashboardGroup === 'all' ? 'is-active' : ''}" data-group="all">Tất cả (${state.exams.length})</button>`,
      ...groups.map((g) => {
        const count = state.exams.filter((e) => e.group === g).length;
        return `<button type="button" class="chip ${state.dashboardGroup === g ? 'is-active' : ''}" data-group="${escapeHtml(g)}">${escapeHtml(g)} (${count})</button>`;
      }),
    ].join('');

    wrap.querySelectorAll('[data-group]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.dashboardGroup = chip.dataset.group;
        renderDashboard();
      });
    });
  }

  function renderDashboard() {
    renderZoomHero();
    renderDashboardGroupChips();

    const filtered = getFilteredDashboardExams();
    document.getElementById('dashboard-result-count').textContent = `${filtered.length} chuyên khoa`;

    document.getElementById('btn-view-grid').classList.toggle('is-active', state.layout === 'grid');
    document.getElementById('btn-view-table').classList.toggle('is-active', state.layout === 'table');

    const clearBtn = document.getElementById('dashboard-search-clear');
    clearBtn.classList.toggle('is-visible', state.dashboardSearch.length > 0);

    const container = document.getElementById('dashboard-exam-container');

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          <h3>Không tìm thấy chuyên khoa phù hợp</h3>
          <p>Thử đổi từ khóa tìm kiếm, chọn "Tất cả" hoặc thêm chuyên khoa mới.</p>
          <button type="button" class="btn btn-primary btn-sm" id="empty-reset-filter">Xóa bộ lọc</button>
        </div>
      `;
      document.getElementById('empty-reset-filter')?.addEventListener('click', () => {
        state.dashboardSearch = '';
        state.dashboardGroup = 'all';
        document.getElementById('dashboard-search').value = '';
        renderDashboard();
      });
      return;
    }

    if (state.layout === 'grid') {
      container.innerHTML = `
        <div class="exam-grid">
          ${filtered
            .map((exam) => {
              const url = safeUrl(exam.url);
              const qrSrc = getExamQR(exam, false);
              return `
                <article class="exam-card">
                  <div class="exam-card-body">
                    <div class="exam-card-badges">
                      ${exam.group ? `<span class="badge badge-group">${escapeHtml(exam.group)}</span>` : ''}
                      ${exam.code ? `<span class="exam-code">${escapeHtml(exam.code)}</span>` : ''}
                    </div>
                    <h3 class="exam-card-title">${escapeHtml(exam.name)}</h3>
                    ${exam.note ? `<p class="exam-card-note">${escapeHtml(exam.note)}</p>` : ''}
                    <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="exam-url-link" title="${escapeHtml(url)}">${escapeHtml(url)}</a>
                    <div class="exam-card-actions">
                      <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                        <span>Mở link thi</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                          <polyline points="15 3 21 3 21 9"></polyline>
                          <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                      </a>
                      <button type="button" class="btn btn-outline btn-sm" data-copy-url="${escapeHtml(url)}">Sao chép</button>
                    </div>
                  </div>
                  <button type="button" class="qr-tile" data-view-qr="${escapeHtml(exam.id)}" aria-label="Phóng to mã QR của ${escapeHtml(exam.name)}" title="Nhấn để phóng to tối đa mã QR">
                    <img src="${qrSrc}" alt="Mã QR ${escapeHtml(exam.name)}" class="qr-tile-img" loading="lazy" />
                    <span class="qr-tile-label">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <polyline points="9 21 3 21 3 15"></polyline>
                        <line x1="21" y1="3" x2="14" y2="10"></line>
                        <line x1="3" y1="21" x2="10" y2="14"></line>
                      </svg>
                      Phóng to
                    </span>
                  </button>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 56px;">STT</th>
                <th>Chuyên khoa</th>
                <th>Nhóm</th>
                <th>Đường dẫn thi</th>
                <th style="text-align: center; width: 96px;">Mã QR</th>
                <th style="width: 150px;">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((exam, idx) => {
                  const url = safeUrl(exam.url);
                  const qrSrc = getExamQR(exam, false);
                  return `
                    <tr>
                      <td style="color: var(--text-muted); font-weight: 600;">${idx + 1}</td>
                      <td>
                        <div class="table-name">${escapeHtml(exam.name)}</div>
                        ${exam.note ? `<div class="table-sub">${escapeHtml(exam.note)}</div>` : ''}
                      </td>
                      <td>
                        ${exam.group ? `<span class="badge badge-group">${escapeHtml(exam.group)}</span>` : '<span style="color: var(--text-muted);">—</span>'}
                      </td>
                      <td class="table-url-cell">
                        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="table-url-link" title="${escapeHtml(url)}">
                          ${escapeHtml(url)}
                        </a>
                      </td>
                      <td style="text-align: center;">
                        <button type="button" class="qr-thumb-sm" data-view-qr="${escapeHtml(exam.id)}" title="Phóng to mã QR">
                          <img src="${qrSrc}" alt="Mã QR ${escapeHtml(exam.name)}" loading="lazy" />
                        </button>
                      </td>
                      <td>
                        <div class="table-actions">
                          <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Vào thi</a>
                          <button type="button" class="btn btn-outline btn-icon" data-copy-url="${escapeHtml(url)}" title="Sao chép URL" aria-label="Sao chép URL">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    container.querySelectorAll('[data-view-qr]').forEach((btn) => {
      btn.addEventListener('click', () => openQRLightbox(btn.dataset.viewQr));
    });
    container.querySelectorAll('[data-copy-url]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copyUrl, 'Đã sao chép đường dẫn thi'));
    });
  }

  // --- Render Zoom Management View ---
  function renderZoomView() {
    const today = getTodayISO();
    const todayCount = state.zooms.filter((z) => z.date === today).length;
    const upcomingCount = state.zooms.filter((z) => z.date > today).length;
    const pastCount = state.zooms.filter((z) => z.date < today).length;

    document.getElementById('zoom-stats').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Tổng số buổi Zoom</div>
        <div class="stat-value">${state.zooms.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Hôm nay (${formatDateVN(today)})</div>
        <div class="stat-value" style="color: var(--success);">${todayCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Sắp tới</div>
        <div class="stat-value" style="color: var(--zoom);">${upcomingCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Đã qua</div>
        <div class="stat-value" style="color: var(--text-muted);">${pastCount}</div>
      </div>
    `;

    document.querySelectorAll('#zoom-status-chips .chip').forEach((c) => {
      c.classList.toggle('is-active', c.dataset.status === state.zoomFilterStatus);
    });

    document.getElementById('btn-clear-zoom-date').style.display = state.zoomFilterDate ? 'inline-flex' : 'none';

    const filtered = state.zooms.filter((z) => {
      if (state.zoomFilterDate && z.date !== state.zoomFilterDate) return false;
      if (state.zoomFilterStatus !== 'all' && getZoomStatus(z.date) !== state.zoomFilterStatus) return false;
      return true;
    });

    const container = document.getElementById('zoom-schedule-container');
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="23 7 16 12 23 17 23 7"></polygon>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
            </svg>
          </div>
          <h3>Chưa có lịch Zoom nào khớp bộ lọc</h3>
          <p>Nhấn "Thêm link Zoom" để tạo link mới theo ngày thi.</p>
          <button type="button" class="btn btn-primary btn-sm" id="empty-add-zoom">Thêm link Zoom</button>
        </div>
      `;
      document.getElementById('empty-add-zoom')?.addEventListener('click', () => openZoomModal());
      return;
    }

    // Group by date; sort today first, then upcoming ascending, then past descending
    const groupsMap = new Map();
    sortZooms(filtered).forEach((z) => {
      if (!groupsMap.has(z.date)) groupsMap.set(z.date, []);
      groupsMap.get(z.date).push(z);
    });

    const dates = Array.from(groupsMap.keys()).sort((a, b) => {
      const rank = (d) => (d === today ? 0 : d > today ? 1 : 2);
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return ra === 2 ? b.localeCompare(a) : a.localeCompare(b);
    });

    container.innerHTML = dates
      .map((date) => {
        const status = getZoomStatus(date);
        const statusBadge =
          status === 'today'
            ? '<span class="badge badge-today">Ưu tiên hiển thị Dashboard</span>'
            : status === 'upcoming'
              ? '<span class="badge badge-upcoming">Sắp tới</span>'
              : '<span class="badge badge-past">Đã qua</span>';

        return `
          <div class="zoom-date-group">
            <div class="zoom-date-header">
              <h3 class="zoom-date-title">${escapeHtml(getRelativeDateLabel(date))}</h3>
              ${statusBadge}
            </div>
            <div class="zoom-list">
              ${groupsMap
                .get(date)
                .map((z) => {
                  const url = safeUrl(z.url);
                  const cls = `zoom-card${status === 'today' ? ' is-today' : ''}${z.pinned ? ' is-pinned' : ''}`;
                  return `
                    <article class="${cls}">
                      <div class="zoom-card-left">
                        <div class="zoom-time-box">
                          <div class="zoom-time-start">${escapeHtml(z.start || '--:--')}</div>
                          <div class="zoom-time-end">${escapeHtml(z.end || '--:--')}</div>
                        </div>
                        <div class="zoom-card-info">
                          <div class="zoom-card-title-row">
                            <h4 class="zoom-card-title">${escapeHtml(z.title)}</h4>
                            ${z.pinned ? '<span class="badge badge-pin">Đã ghim</span>' : ''}
                          </div>
                          ${z.note ? `<p class="zoom-card-note">${escapeHtml(z.note)}</p>` : ''}
                          <div class="zoom-creds-inline">
                            ${
                              z.meetingId
                                ? `<button type="button" class="inline-cred-btn" data-copy="${escapeHtml(z.meetingId)}" data-copy-label="Đã sao chép Meeting ID">ID: <strong>${escapeHtml(z.meetingId)}</strong></button>`
                                : ''
                            }
                            ${
                              z.passcode
                                ? `<button type="button" class="inline-cred-btn" data-copy="${escapeHtml(z.passcode)}" data-copy-label="Đã sao chép Passcode">Pass: <strong>${escapeHtml(z.passcode)}</strong></button>`
                                : ''
                            }
                            <button type="button" class="inline-cred-btn" data-copy="${escapeHtml(url)}" data-copy-label="Đã sao chép link Zoom">Sao chép URL</button>
                          </div>
                        </div>
                      </div>
                      <div class="zoom-card-actions">
                        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Mở Zoom</a>
                        <button type="button" class="btn ${z.pinned ? 'btn-soft' : 'btn-outline'} btn-sm" data-pin-zoom="${escapeHtml(z.id)}" title="Ghim ưu tiên lên Dashboard">
                          ${z.pinned ? 'Bỏ ghim' : 'Ghim'}
                        </button>
                        <button type="button" class="btn btn-outline btn-icon" data-edit-zoom="${escapeHtml(z.id)}" title="Chỉnh sửa" aria-label="Chỉnh sửa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 20h9"></path>
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                          </svg>
                        </button>
                        <button type="button" class="btn btn-danger-soft btn-icon" data-delete-zoom="${escapeHtml(z.id)}" title="Xóa" aria-label="Xóa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                            <path d="M10 11v6"></path>
                            <path d="M14 11v6"></path>
                          </svg>
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel));
    });
    container.querySelectorAll('[data-pin-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => togglePinZoom(btn.dataset.pinZoom));
    });
    container.querySelectorAll('[data-edit-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => openZoomModal(btn.dataset.editZoom));
    });
    container.querySelectorAll('[data-delete-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => deleteZoom(btn.dataset.deleteZoom));
    });
  }

  // --- Render Manage Exams View ---
  function renderManageView() {
    const customQRCount = state.exams.filter((e) => e.qrMode === 'upload' && e.qrImage).length;
    const groupsCount = getExamGroups().length;

    document.getElementById('manage-stats').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Tổng số chuyên khoa</div>
        <div class="stat-value">${state.exams.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Số nhóm chuyên khoa</div>
        <div class="stat-value">${groupsCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">QR tự động tạo</div>
        <div class="stat-value" style="color: var(--primary);">${state.exams.length - customQRCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Ảnh QR tải lên</div>
        <div class="stat-value" style="color: var(--success);">${customQRCount}</div>
      </div>
    `;

    const q = state.manageSearch.trim().toLowerCase();
    const list = state.exams.filter((e) => {
      if (!q) return true;
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.code || '').toLowerCase().includes(q) ||
        (e.group || '').toLowerCase().includes(q) ||
        (e.url || '').toLowerCase().includes(q)
      );
    });

    const container = document.getElementById('manage-exam-container');
    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Chưa có chuyên khoa nào</h3>
          <p>Nhấn "Thêm chuyên khoa" hoặc "Nhập nhanh" để bắt đầu tạo danh sách thi.</p>
          <button type="button" class="btn btn-primary btn-sm" id="empty-add-exam">Thêm chuyên khoa</button>
        </div>
      `;
      document.getElementById('empty-add-exam')?.addEventListener('click', () => openExamModal());
      return;
    }

    container.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 52px;">STT</th>
              <th>Chuyên khoa</th>
              <th>Mã / Nhóm</th>
              <th>Đường dẫn thi</th>
              <th style="text-align: center;">QR</th>
              <th style="width: 112px;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((exam, idx) => {
                const url = safeUrl(exam.url);
                const qrSrc = getExamQR(exam, false);
                return `
                  <tr>
                    <td style="color: var(--text-muted); font-weight: 600;">${idx + 1}</td>
                    <td>
                      <div class="table-name">${escapeHtml(exam.name)}</div>
                      ${exam.note ? `<div class="table-sub">${escapeHtml(exam.note)}</div>` : ''}
                    </td>
                    <td>
                      <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                        ${exam.code ? `<span class="exam-code">${escapeHtml(exam.code)}</span>` : ''}
                        ${exam.group ? `<span class="badge badge-group">${escapeHtml(exam.group)}</span>` : ''}
                      </div>
                    </td>
                    <td class="table-url-cell">
                      <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="table-url-link" title="${escapeHtml(url)}">${escapeHtml(url)}</a>
                    </td>
                    <td style="text-align: center;">
                      <button type="button" class="qr-thumb-sm" data-view-qr="${escapeHtml(exam.id)}" title="${exam.qrMode === 'upload' ? 'Ảnh QR tải lên - Nhấn để phóng to' : 'QR tự động - Nhấn để phóng to'}">
                        <img src="${qrSrc}" alt="QR ${escapeHtml(exam.name)}" loading="lazy" />
                      </button>
                    </td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-outline btn-icon" data-edit-exam="${escapeHtml(exam.id)}" title="Chỉnh sửa" aria-label="Chỉnh sửa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 20h9"></path>
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                          </svg>
                        </button>
                        <button type="button" class="btn btn-danger-soft btn-icon" data-delete-exam="${escapeHtml(exam.id)}" title="Xóa" aria-label="Xóa">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                            <path d="M10 11v6"></path>
                            <path d="M14 11v6"></path>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelectorAll('[data-view-qr]').forEach((btn) => {
      btn.addEventListener('click', () => openQRLightbox(btn.dataset.viewQr));
    });
    container.querySelectorAll('[data-edit-exam]').forEach((btn) => {
      btn.addEventListener('click', () => openExamModal(btn.dataset.editExam));
    });
    container.querySelectorAll('[data-delete-exam]').forEach((btn) => {
      btn.addEventListener('click', () => deleteExam(btn.dataset.deleteExam));
    });
  }

  function renderAll() {
    renderHeaderMeta();
    if (state.view === 'dashboard') renderDashboard();
    if (state.view === 'zoom') renderZoomView();
    if (state.view === 'manage') renderManageView();
  }

  // --- QR Lightbox ---
  function openQRLightbox(examId) {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam) return;
    state.currentModalExam = exam;
    const url = safeUrl(exam.url);
    const qrSrc = getExamQR(exam, true);

    document.getElementById('qr-modal-title').textContent = exam.name;
    document.getElementById('qr-modal-badge').innerHTML = [
      exam.group ? `<span class="badge badge-group">${escapeHtml(exam.group)}</span>` : '',
      exam.code ? `<span class="exam-code" style="margin-left: 6px;">${escapeHtml(exam.code)}</span>` : '',
    ].join('');
    document.getElementById('qr-modal-img').src = qrSrc;
    document.getElementById('qr-modal-img').alt = `Mã QR phóng to - ${exam.name}`;
    const urlEl = document.getElementById('qr-modal-url');
    urlEl.href = url;
    urlEl.textContent = url;
    document.getElementById('qr-modal-open-btn').href = url;
    openModal('modal-qr');
  }

  // --- Exam CRUD ---
  function setExamQRMode(mode) {
    state.qrMode = mode;
    document.getElementById('qr-tab-auto').classList.toggle('is-active', mode === 'auto');
    document.getElementById('qr-tab-upload').classList.toggle('is-active', mode === 'upload');
    document.getElementById('qr-mode-auto-panel').style.display = mode === 'auto' ? 'block' : 'none';
    document.getElementById('qr-mode-upload-panel').style.display = mode === 'upload' ? 'block' : 'none';
    updateExamQRPreview();
  }

  function updateExamQRPreview() {
    const preview = document.getElementById('exam-qr-preview');
    const urlVal = safeUrl(document.getElementById('exam-url').value) || 'https://exam.congty.vn';
    if (state.qrMode === 'upload' && state.qrUploadData) {
      preview.src = state.qrUploadData;
    } else {
      preview.src = generateQRDataURL(urlVal, 6, 3);
    }
  }

  function openExamModal(examId = null) {
    const exam = examId ? state.exams.find((e) => e.id === examId) : null;
    document.getElementById('exam-modal-title').textContent = exam ? 'Chỉnh sửa chuyên khoa' : 'Thêm chuyên khoa mới';
    document.getElementById('exam-id').value = exam ? exam.id : '';
    document.getElementById('exam-name').value = exam ? exam.name : '';
    document.getElementById('exam-code').value = exam ? exam.code || '' : '';
    document.getElementById('exam-group').value = exam ? exam.group || '' : '';
    document.getElementById('exam-url').value = exam ? exam.url : '';
    document.getElementById('exam-note').value = exam ? exam.note || '' : '';
    document.getElementById('exam-qr-file').value = '';
    state.qrUploadData = exam && exam.qrImage ? exam.qrImage : '';
    setExamQRMode(exam && exam.qrMode === 'upload' && exam.qrImage ? 'upload' : 'auto');
    openModal('modal-exam');
    setTimeout(() => document.getElementById('exam-name').focus(), 60);
  }

  function handleSaveExam(e) {
    e.preventDefault();
    const id = document.getElementById('exam-id').value;
    const name = document.getElementById('exam-name').value.trim();
    const code = document.getElementById('exam-code').value.trim();
    const group = document.getElementById('exam-group').value.trim();
    const url = safeUrl(document.getElementById('exam-url').value);
    const note = document.getElementById('exam-note').value.trim();

    if (!name || !url) {
      showToast('Vui lòng nhập tên chuyên khoa và đường dẫn hợp lệ.', 'error');
      return;
    }

    const useUpload = state.qrMode === 'upload' && Boolean(state.qrUploadData);
    const payload = {
      id: id || generateId('ex'),
      name,
      code,
      group,
      url,
      note,
      qrMode: useUpload ? 'upload' : 'auto',
      qrImage: useUpload ? state.qrUploadData : '',
    };

    if (id) {
      state.exams = state.exams.map((item) => (item.id === id ? payload : item));
      showToast('Đã cập nhật chuyên khoa', 'success');
    } else {
      state.exams.unshift(payload);
      showToast('Đã thêm chuyên khoa mới', 'success');
    }

    saveExams();
    closeModal('modal-exam');
    renderAll();
  }

  function deleteExam(id) {
    const exam = state.exams.find((e) => e.id === id);
    if (!exam) return;
    if (!confirm(`Bạn có chắc muốn xóa chuyên khoa "${exam.name}"?`)) return;
    state.exams = state.exams.filter((e) => e.id !== id);
    saveExams();
    renderAll();
    showToast('Đã xóa chuyên khoa', 'success');
  }

  // --- Zoom CRUD ---
  function openZoomModal(zoomId = null) {
    const zoom = zoomId ? state.zooms.find((z) => z.id === zoomId) : null;
    document.getElementById('zoom-modal-title').textContent = zoom ? 'Chỉnh sửa lịch Zoom' : 'Thêm lịch Zoom mới';
    document.getElementById('zoom-id').value = zoom ? zoom.id : '';
    document.getElementById('zoom-title').value = zoom ? zoom.title : '';
    document.getElementById('zoom-date').value = zoom ? zoom.date : getTodayISO();
    document.getElementById('zoom-start').value = zoom ? zoom.start || '08:00' : '08:00';
    document.getElementById('zoom-end').value = zoom ? zoom.end || '11:30' : '11:30';
    document.getElementById('zoom-url').value = zoom ? zoom.url : '';
    document.getElementById('zoom-meeting-id').value = zoom ? zoom.meetingId || '' : '';
    document.getElementById('zoom-passcode').value = zoom ? zoom.passcode || '' : '';
    document.getElementById('zoom-note').value = zoom ? zoom.note || '' : '';
    document.getElementById('zoom-pinned').checked = Boolean(zoom && zoom.pinned);
    openModal('modal-zoom');
    setTimeout(() => document.getElementById('zoom-title').focus(), 60);
  }

  function handleSaveZoom(e) {
    e.preventDefault();
    const id = document.getElementById('zoom-id').value;
    const title = document.getElementById('zoom-title').value.trim();
    const date = document.getElementById('zoom-date').value;
    const start = document.getElementById('zoom-start').value;
    const end = document.getElementById('zoom-end').value;
    const url = safeUrl(document.getElementById('zoom-url').value);
    const meetingId = document.getElementById('zoom-meeting-id').value.trim();
    const passcode = document.getElementById('zoom-passcode').value.trim();
    const note = document.getElementById('zoom-note').value.trim();
    const pinned = document.getElementById('zoom-pinned').checked;

    if (!title || !date || !url) {
      showToast('Vui lòng nhập tên phòng, ngày và đường dẫn Zoom.', 'error');
      return;
    }

    if (pinned) {
      state.zooms = state.zooms.map((z) => ({ ...z, pinned: false }));
    }

    const payload = {
      id: id || generateId('zm'),
      title,
      date,
      start,
      end,
      url,
      meetingId,
      passcode,
      note,
      pinned,
    };

    if (id) {
      state.zooms = state.zooms.map((z) => (z.id === id ? payload : z));
      showToast('Đã cập nhật lịch Zoom', 'success');
    } else {
      state.zooms.push(payload);
      showToast('Đã thêm lịch Zoom mới', 'success');
    }

    if (pinned) state.activeHeroZoomId = payload.id;
    saveZooms();
    closeModal('modal-zoom');
    renderAll();
  }

  function togglePinZoom(id) {
    const target = state.zooms.find((z) => z.id === id);
    if (!target) return;
    const nextPinned = !target.pinned;
    state.zooms = state.zooms.map((z) => ({
      ...z,
      pinned: z.id === id ? nextPinned : false,
    }));
    state.activeHeroZoomId = nextPinned ? id : null;
    saveZooms();
    renderAll();
    showToast(nextPinned ? 'Đã ghim ưu tiên lên Dashboard' : 'Đã bỏ ghim ưu tiên', 'success');
  }

  function deleteZoom(id) {
    const target = state.zooms.find((z) => z.id === id);
    if (!target) return;
    if (!confirm(`Bạn có chắc muốn xóa buổi Zoom "${target.title}"?`)) return;
    state.zooms = state.zooms.filter((z) => z.id !== id);
    if (state.activeHeroZoomId === id) state.activeHeroZoomId = null;
    saveZooms();
    renderAll();
    showToast('Đã xóa lịch Zoom', 'success');
  }

  // --- Bulk Import ---
  function parseImportLines(text) {
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const delim = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ',';
        const parts = line.split(delim).map((p) => p.trim());
        const name = parts[0] || '';
        const url = safeUrl(parts[1] || '');
        const group = parts[2] || '';
        const code = parts[3] || '';
        const note = parts[4] || '';
        if (!name || !url) return null;
        return {
          id: generateId('ex'),
          name,
          url,
          group,
          code,
          note,
          qrMode: 'auto',
          qrImage: '',
        };
      })
      .filter(Boolean);
  }

  // --- Export JSON ---
  function exportDataJSON() {
    const data = {
      exportedAt: new Date().toISOString(),
      exams: state.exams,
      zooms: state.zooms,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thicu-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống file sao lưu JSON', 'success');
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('brand-home').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('dashboard');
    });

    // Dashboard search & view toggle
    const dashSearch = document.getElementById('dashboard-search');
    dashSearch.addEventListener('input', (e) => {
      state.dashboardSearch = e.target.value;
      renderDashboard();
    });
    document.getElementById('dashboard-search-clear').addEventListener('click', () => {
      state.dashboardSearch = '';
      dashSearch.value = '';
      renderDashboard();
      dashSearch.focus();
    });

    document.getElementById('btn-view-grid').addEventListener('click', () => {
      state.layout = 'grid';
      localStorage.setItem(STORAGE_KEYS.layout, 'grid');
      renderDashboard();
    });
    document.getElementById('btn-view-table').addEventListener('click', () => {
      state.layout = 'table';
      localStorage.setItem(STORAGE_KEYS.layout, 'table');
      renderDashboard();
    });

    // Quick add buttons
    document.getElementById('btn-quick-add-exam').addEventListener('click', () => openExamModal());
    document.getElementById('btn-add-exam').addEventListener('click', () => openExamModal());
    document.getElementById('btn-add-zoom').addEventListener('click', () => openZoomModal());

    // Manage search
    document.getElementById('manage-search').addEventListener('input', (e) => {
      state.manageSearch = e.target.value;
      renderManageView();
    });

    // Zoom filters
    document.querySelectorAll('#zoom-status-chips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.zoomFilterStatus = chip.dataset.status;
        renderZoomView();
      });
    });
    document.getElementById('zoom-filter-date').addEventListener('change', (e) => {
      state.zoomFilterDate = e.target.value;
      renderZoomView();
    });
    document.getElementById('btn-clear-zoom-date').addEventListener('click', () => {
      state.zoomFilterDate = '';
      document.getElementById('zoom-filter-date').value = '';
      renderZoomView();
    });

    // Forms
    document.getElementById('form-exam').addEventListener('submit', handleSaveExam);
    document.getElementById('form-zoom').addEventListener('submit', handleSaveZoom);

    // QR source tabs & live preview
    document.getElementById('qr-tab-auto').addEventListener('click', () => setExamQRMode('auto'));
    document.getElementById('qr-tab-upload').addEventListener('click', () => setExamQRMode('upload'));
    document.getElementById('exam-url').addEventListener('input', updateExamQRPreview);
    document.getElementById('exam-qr-file').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        showToast('Vui lòng chọn ảnh QR nhỏ hơn 2MB.', 'error');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.qrUploadData = String(reader.result || '');
        updateExamQRPreview();
      };
      reader.readAsDataURL(file);
    });

    // QR modal actions
    document.getElementById('qr-modal-copy-btn').addEventListener('click', () => {
      if (!state.currentModalExam) return;
      copyText(safeUrl(state.currentModalExam.url), 'Đã sao chép đường dẫn thi');
    });
    document.getElementById('qr-modal-download-btn').addEventListener('click', () => {
      if (!state.currentModalExam) return;
      const src = getExamQR(state.currentModalExam, true);
      const a = document.createElement('a');
      a.href = src;
      const slug = (state.currentModalExam.code || state.currentModalExam.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-');
      a.download = `qr-${slug || 'exam'}.png`;
      a.click();
    });

    // Import modal
    document.getElementById('btn-open-import').addEventListener('click', () => {
      document.getElementById('import-textarea').value = '';
      document.getElementById('import-preview-count').textContent = 'Phát hiện 0 dòng hợp lệ';
      openModal('modal-import');
    });
    document.getElementById('import-textarea').addEventListener('input', (e) => {
      const parsed = parseImportLines(e.target.value);
      document.getElementById('import-preview-count').textContent = `Phát hiện ${parsed.length} dòng hợp lệ`;
    });
    document.getElementById('btn-confirm-import').addEventListener('click', () => {
      const parsed = parseImportLines(document.getElementById('import-textarea').value);
      if (parsed.length === 0) {
        showToast('Chưa có dòng hợp lệ nào để nhập.', 'error');
        return;
      }
      state.exams = [...parsed, ...state.exams];
      saveExams();
      closeModal('modal-import');
      renderAll();
      showToast(`Đã nhập ${parsed.length} chuyên khoa thành công`, 'success');
    });

    // Export & reset
    document.getElementById('btn-export-json').addEventListener('click', exportDataJSON);
    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      if (!confirm('Khôi phục dữ liệu mẫu sẽ thay thế toàn bộ danh sách chuyên khoa và lịch Zoom hiện tại. Tiếp tục?')) return;
      state.exams = createDefaultExams();
      state.zooms = createDefaultZooms();
      state.activeHeroZoomId = null;
      saveExams();
      saveZooms();
      renderAll();
      showToast('Đã khôi phục dữ liệu mẫu', 'success');
    });

    // Close modals (buttons, backdrop click, ESC)
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => closeModal(m.id));
      }
    });

    // Hash routing on load
    const hash = window.location.hash.replace('#', '');
    if (['dashboard', 'zoom', 'manage'].includes(hash)) {
      state.view = hash;
    }
  }

  function init() {
    bindEvents();
    switchView(state.view);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
