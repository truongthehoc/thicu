import { useEffect, useMemo, useState } from 'react';
import { formatDateVN, getRelativeDateLabel, getTodayISO } from '../utils/date';
import { getShiftBadgeStyle, getShiftRowStyle, getShiftTheme } from '../utils/shiftTheme';
import { DateInputVN } from './DateInputVN';
import { Pagination } from './Pagination';

function pickDefaultDate(dates, today) {
  if (!dates || dates.length === 0) return 'all';
  if (dates.some((d) => d.date === today)) return today;
  const upcoming = dates.find((d) => d.date > today);
  if (upcoming) return upcoming.date;
  return dates[dates.length - 1].date;
}

export function ShiftBadge({ shift }) {
  if (!shift) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  const theme = getShiftTheme(shift);
  return (
    <span className="badge badge-shift" style={getShiftBadgeStyle(shift)}>
      <span className="shift-dot" style={{ backgroundColor: theme.dot }} aria-hidden="true" />
      <span>{shift}</span>
    </span>
  );
}

export function CandidateRosterSection({
  candidates = [],
  dates = [],
  today = getTodayISO(),
  loading = false,
}) {
  const [selectedDate, setSelectedDate] = useState(() => pickDefaultDate(dates, today));
  const [userPickedDate, setUserPickedDate] = useState(false);
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Auto-select today (or nearest exam day) once dates finish loading if user hasn't picked manually
  useEffect(() => {
    if (!userPickedDate && dates.length > 0) {
      setSelectedDate(pickDefaultDate(dates, today));
    }
  }, [dates, today, userPickedDate]);

  useEffect(() => {
    setPage(1);
  }, [selectedDate, search, specialtyFilter, shiftFilter]);

  const dateCandidates = useMemo(() => {
    if (!selectedDate || selectedDate === 'all') return candidates;
    return candidates.filter((c) => c.examDate === selectedDate);
  }, [candidates, selectedDate]);

  const availableSpecialties = useMemo(() => {
    const map = new Map();
    dateCandidates.forEach((c) => {
      if (!c.specialtyName) return;
      map.set(c.specialtyName, (map.get(c.specialtyName) || 0) + 1);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'vi'));
  }, [dateCandidates]);

  const availableShifts = useMemo(() => {
    const map = new Map();
    dateCandidates.forEach((c) => {
      if (!c.examShift) return;
      map.set(c.examShift, (map.get(c.examShift) || 0) + 1);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'vi'));
  }, [dateCandidates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dateCandidates.filter((c) => {
      if (specialtyFilter !== 'all' && c.specialtyName !== specialtyFilter) return false;
      if (shiftFilter !== 'all' && c.examShift !== shiftFilter) return false;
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
  }, [dateCandidates, specialtyFilter, shiftFilter, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handleSelectDate = (nextDate) => {
    setUserPickedDate(true);
    setSelectedDate(nextDate);
    setSpecialtyFilter('all');
    setShiftFilter('all');
  };

  return (
    <div className="roster-section-shell">
      <div className="roster-fixed-toolbar">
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
              {availableSpecialties.length > 0 && (
                <select
                  className="form-control roster-filter-select"
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  aria-label="Lọc theo chuyên khoa đăng ký"
                >
                  <option value="all">Tất cả chuyên khoa</option>
                  {availableSpecialties.map(([name, count]) => (
                    <option key={name} value={name}>
                      {name} ({count})
                    </option>
                  ))}
                </select>
              )}

              {availableShifts.length > 0 && (
                <select
                  className="form-control roster-filter-select"
                  value={shiftFilter}
                  onChange={(e) => setShiftFilter(e.target.value)}
                  aria-label="Lọc theo ca thi"
                >
                  <option value="all">Tất cả ca thi</option>
                  {availableShifts.map(([name, count]) => (
                    <option key={name} value={name}>
                      {name} ({count})
                    </option>
                  ))}
                </select>
              )}

              <DateInputVN
                className="form-control roster-date-input"
                value={selectedDate === 'all' ? '' : selectedDate}
                onChange={(iso) => handleSelectDate(iso || 'all')}
                ariaLabel="Chọn ngày thi (dd/MM/yyyy)"
                allowClear
              />
            </div>
          </div>

          {/* Date switcher pills */}
          <div className="filter-chips" role="group" aria-label="Chọn ngày thi">
            <button
              type="button"
              className={`chip${selectedDate === 'all' ? ' is-active' : ''}`}
              onClick={() => handleSelectDate('all')}
            >
              Tất cả ngày ({candidates.length})
            </button>
            {dates.map((d) => {
              const isToday = d.date === today;
              const label = isToday
                ? `Hôm nay • ${formatDateVN(d.date)}`
                : getRelativeDateLabel(d.date);
              return (
                <button
                  key={d.date}
                  type="button"
                  className={`chip${selectedDate === d.date ? ' is-active' : ''}${isToday ? ' is-today-chip' : ''}`}
                  onClick={() => handleSelectDate(d.date)}
                >
                  {label} ({d.count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="roster-scroll-area">
          <div className="empty-state">
            <p style={{ margin: 0 }}>Đang tải danh sách thí sinh...</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="roster-scroll-area">
          <div className="empty-state">
            <h3>
              Chưa có thí sinh nào
              {selectedDate !== 'all' ? ` trong ngày ${formatDateVN(selectedDate)}` : ''}
            </h3>
            <p>
              {candidates.length > 0
                ? 'Thử chọn ngày khác, bấm "Tất cả ngày" hoặc xóa từ khóa tìm kiếm.'
                : 'Danh sách thí sinh dự thi theo ngày sẽ hiển thị tại đây sau khi quản trị viên cập nhật.'}
            </p>
            {(search ||
              specialtyFilter !== 'all' ||
              shiftFilter !== 'all' ||
              (selectedDate !== 'all' && candidates.length > 0)) && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSearch('');
                  setSpecialtyFilter('all');
                  setShiftFilter('all');
                  handleSelectDate('all');
                }}
              >
                Xem tất cả danh sách
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop: Only table body scrolls cleanly, header & pagination stay pinned */}
          <div className="table-wrap roster-desktop-table roster-table-shell">
            <div className="roster-table-scroll">
              <table className="data-table roster-data-table">
                <thead>
                  <tr>
                    <th style={{ width: 52 }}>STT</th>
                    <th style={{ width: 108 }}>Mã NV</th>
                    <th style={{ minWidth: 165 }}>Họ tên</th>
                    <th>Email</th>
                    <th style={{ minWidth: 140 }}>Khoa/phòng</th>
                    <th>Chuyên khoa đăng ký</th>
                    <th style={{ width: 108 }}>Ngày thi</th>
                    <th>Ca thi</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((c, idx) => (
                    <tr
                      key={c.id}
                      className={c.examShift ? 'shift-row' : undefined}
                      style={getShiftRowStyle(c.examShift)}
                    >
                      <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td>
                        <span className="exam-code">{c.employeeCode}</span>
                      </td>
                      <td>
                        <div className="table-name">{c.fullName}</div>
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        {c.email || '—'}
                      </td>
                      <td>{c.department || '—'}</td>
                      <td>
                        <span className="badge badge-group">{c.specialtyName}</span>
                      </td>
                      <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {formatDateVN(c.examDate)}
                      </td>
                      <td>
                        <ShiftBadge shift={c.examShift} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={filtered.length}
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemLabel="thí sinh"
            />
          </div>

          {/* Mobile Cards */}
          <div className="roster-mobile-list">
            {paged.map((c, idx) => (
              <article
                key={c.id}
                className={`candidate-mobile-card${c.examShift ? ' shift-row' : ''}`}
                style={getShiftRowStyle(c.examShift)}
              >
                <div className="candidate-mobile-top">
                  <div style={{ minWidth: 0 }}>
                    <div className="candidate-mobile-name">
                      <span className="candidate-mobile-idx">
                        #{(safePage - 1) * pageSize + idx + 1}
                      </span>{' '}
                      {c.fullName}
                    </div>
                    {c.department && <div className="candidate-mobile-sub">{c.department}</div>}
                  </div>
                  <span className="exam-code">{c.employeeCode}</span>
                </div>

                <div className="candidate-mobile-badges">
                  <span className="badge badge-group">{c.specialtyName}</span>
                  {c.examShift && <ShiftBadge shift={c.examShift} />}
                </div>

                <div className="candidate-mobile-meta">
                  <span>
                    Ngày thi: <strong>{formatDateVN(c.examDate)}</strong>
                  </span>
                  {c.email && <span className="candidate-mobile-email">{c.email}</span>}
                </div>
              </article>
            ))}

            <div className="pagination-card">
              <Pagination
                totalItems={filtered.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                itemLabel="thí sinh"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
