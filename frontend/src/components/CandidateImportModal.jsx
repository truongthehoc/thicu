import { useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { formatDateVN, getTodayISO } from '../utils/date';
import { useToast } from './Toast';

function splitCsvLine(line, delim) {
  if (delim !== ',' && delim !== ';') {
    return line.split(delim).map((p) => p.trim());
  }
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normalizeDateISO(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const [, y, mo, d] = m;
    const mm = Number(mo);
    const dd = Number(d);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return '';
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    const mm = Number(mo);
    const dd = Number(d);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return '';
  }

  return '';
}

function isHeaderRow(parts) {
  const joined = parts.join(' ').toLowerCase();
  return (
    (joined.includes('mã nhân viên') || joined.includes('ma nhan vien') || joined.includes('mã nv')) &&
    (joined.includes('họ tên') || joined.includes('ho ten'))
  );
}

function parseCandidateLines(raw) {
  const valid = [];
  const invalid = [];

  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;

    const delim = line.includes('|')
      ? '|'
      : line.includes('\t')
        ? '\t'
        : line.includes(';')
          ? ';'
          : ',';

    const parts = splitCsvLine(line, delim);
    if (isHeaderRow(parts)) return;

    // Order: Mã nhân viên | Họ tên | Email | Khoa/phòng | Chuyên khoa đăng ký | Ngày thi | Ca thi
    const employeeCode = parts[0] || '';
    const fullName = parts[1] || '';
    const email = parts[2] || '';
    const department = parts[3] || '';
    const specialtyName = parts[4] || '';
    const examDate = normalizeDateISO(parts[5] || '');
    const examShift = parts[6] || '';

    if (!employeeCode || !fullName || !specialtyName || !examDate) {
      invalid.push({ lineNumber: idx + 1, line });
      return;
    }

    valid.push({
      employeeCode,
      fullName,
      email,
      department,
      specialtyName,
      examDate,
      examShift,
    });
  });

  return { valid, invalid };
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function CandidateImportModal({ specialties = [], onClose, onImported }) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [replaceDates, setReplaceDates] = useState(false);
  const [saving, setSaving] = useState(false);

  const { valid: parsed, invalid: skipped } = useMemo(() => parseCandidateLines(text), [text]);

  const sampleDateVN = formatDateVN(getTodayISO());
  const sampleSpec1 = specialties[0]?.name || 'Da liễu';
  const sampleSpec2 = specialties[1]?.name || 'Cấp cứu';

  const sampleRows = [
    ['NV00101', 'Nguyễn Văn An', 'an.nv@benhvien.vn', 'Khoa Nội tổng hợp', sampleSpec1, sampleDateVN, 'Ca sáng (08:00 - 09:30)'],
    ['NV00102', 'Trần Thị Bình', 'binh.tt@benhvien.vn', 'Khoa Cấp cứu', sampleSpec2, sampleDateVN, 'Ca chiều (13:30 - 15:00)'],
  ];

  const handleDownloadTemplate = () => {
    const header = [
      'Mã nhân viên',
      'Họ tên',
      'Email',
      'Khoa/phòng',
      'Chuyên khoa đăng ký',
      'Ngày thi',
      'Ca thi',
    ];
    const csvLines = [header, ...sampleRows]
      .map((row) => row.map(csvEscape).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csvLines}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-danh-sach-thi.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file mẫu Excel (.csv)', 'success');
  };

  const handleFillSample = () => {
    setText(sampleRows.map((r) => r.join(' | ')).join('\n'));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result || ''));
      showToast(`Đã đọc file "${file.name}"`, 'success');
    };
    reader.onerror = () => showToast('Không thể đọc file vừa chọn.', 'error');
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleImport = async () => {
    if (parsed.length === 0) {
      showToast('Chưa có dòng thí sinh hợp lệ nào để nhập.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.bulkImportCandidates(parsed, replaceDates);
      showToast(`Đã nhập ${res.inserted} thí sinh vào danh sách thi`, 'success');
      onImported();
      onClose();
    } catch (err) {
      showToast(err.message || 'Import danh sách thi thất bại', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cand-import-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-import" style={{ maxWidth: 820 }}>
        <div className="modal-header">
          <h3 className="modal-title" id="cand-import-title">
            Import hàng loạt Danh sách thi
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="import-template-bar">
            <div className="import-format-pill">
              Thứ tự 7 cột:{' '}
              <code>Mã nhân viên | Họ tên | Email | Khoa/phòng | Chuyên khoa đăng ký | Ngày thi | Ca thi</code>
            </div>
            <div className="import-template-actions">
              <button type="button" className="btn btn-soft btn-sm" onClick={handleDownloadTemplate}>
                Tải file mẫu (.csv)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload file .csv / .txt
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleFillSample}>
                Chèn dòng mẫu
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.tsv,text/csv,text/plain"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
            </div>
          </div>

          <p className="form-hint" style={{ marginTop: 0, marginBottom: 8, fontSize: 12.5 }}>
            Hỗ trợ upload file <strong>.csv</strong> hoặc copy-paste trực tiếp 7 cột từ <strong>Excel / Google Sheets</strong>. Cột <strong>Ngày thi</strong> hỗ trợ cả <code>DD/MM/YYYY</code> (VD: {sampleDateVN}) lẫn <code>YYYY-MM-DD</code>.
          </p>

          <textarea
            className="form-control"
            style={{ minHeight: 155, fontFamily: 'var(--font-mono)', fontSize: 12 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={sampleRows.map((r) => r.join(' | ')).join('\n')}
          />

          <div style={{ marginTop: 10 }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={replaceDates}
                onChange={(e) => setReplaceDates(e.target.checked)}
              />
              <span>Ghi đè danh sách cũ của các ngày thi có trong file import (tránh trùng lặp khi cập nhật lại)</span>
            </label>
          </div>

          <div className="import-summary-row">
            <span className="import-count-ok">
              Hợp lệ: <strong>{parsed.length}</strong> thí sinh
            </span>
            {skipped.length > 0 && (
              <span className="import-count-warn">
                Thiếu thông tin / sai ngày: <strong>{skipped.length}</strong> dòng (sẽ bỏ qua)
              </span>
            )}
          </div>

          {parsed.length > 0 && (
            <div className="import-preview-wrap">
              <table className="import-preview-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>#</th>
                    <th>Mã NV</th>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>Khoa/phòng</th>
                    <th>Chuyên khoa ĐK</th>
                    <th>Ngày thi</th>
                    <th>Ca thi</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.slice(0, 8).map((row, i) => (
                    <tr key={`${row.employeeCode}-${row.examDate}-${i}`}>
                      <td>{i + 1}</td>
                      <td><span className="exam-code">{row.employeeCode}</span></td>
                      <td><strong>{row.fullName}</strong></td>
                      <td>{row.email || '—'}</td>
                      <td>{row.department || '—'}</td>
                      <td>{row.specialtyName}</td>
                      <td>{formatDateVN(row.examDate)}</td>
                      <td>{row.examShift || '—'}</td>
                    </tr>
                  ))}
                  {parsed.length > 8 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        ... và {parsed.length - 8} thí sinh khác
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || parsed.length === 0}
            onClick={handleImport}
          >
            {saving ? 'Đang import...' : `Import ${parsed.length > 0 ? `${parsed.length} ` : ''}thí sinh`}
          </button>
        </div>
      </div>
    </div>
  );
}
