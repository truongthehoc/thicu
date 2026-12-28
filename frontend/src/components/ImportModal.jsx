import { useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { useToast } from './Toast';

const SAMPLE_ROWS = [
  ['Da liễu', 'DALI', 'https://forms.cloud.microsoft/r/da-lieu'],
  ['Cơ xương khớp', 'NCXK', 'https://forms.cloud.microsoft/r/co-xuong-khop'],
  ['Chấn thương chỉnh hình', 'CTCH', 'https://forms.cloud.microsoft/r/chan-thuong-chinh-hinh'],
  ['Cấp cứu', 'CACU', 'https://forms.cloud.microsoft/r/cap-cuu'],
];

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

function looksLikeUrl(val) {
  const s = String(val || '').trim();
  return /^https?:\/\//i.test(s) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s);
}

function isHeaderRow(parts) {
  const joined = parts.join(' ').toLowerCase();
  return (
    (joined.includes('tên chuyên khoa') || joined.includes('ten chuyen khoa')) &&
    (joined.includes('đường dẫn') || joined.includes('duong dan') || joined.includes('url') || joined.includes('link'))
  );
}

function parseLines(raw) {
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

    // Order: Tên chuyên khoa | Mã | Đường dẫn thi
    const name = parts[0] || '';
    let code = '';
    let url = '';

    if (parts.length >= 3) {
      code = parts[1] || '';
      url = parts[2] || '';
    } else if (parts.length === 2 && looksLikeUrl(parts[1])) {
      // Allow omitting Mã if only Tên | Đường dẫn thi is provided
      url = parts[1];
    }

    if (!name || !looksLikeUrl(url)) {
      invalid.push({ lineNumber: idx + 1, line });
      return;
    }

    valid.push({ name, code, url });
  });

  return { valid, invalid };
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function ImportModal({ specialties = [], onClose, onImported }) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  const { valid: parsed, invalid: skipped } = useMemo(() => parseLines(text), [text]);

  const handleFillSample = () => {
    const sample = SAMPLE_ROWS.map((r) => r.join(' | ')).join('\n');
    setText(sample);
  };

  const handleFillFromCatalog = () => {
    if (specialties.length === 0) {
      showToast('Danh mục chuyên khoa đang trống.', 'error');
      return;
    }
    const lines = specialties.map((s) => `${s.name} | ${s.code || ''} | `);
    setText(lines.join('\n'));
    showToast(`Đã điền sẵn ${specialties.length} chuyên khoa — chỉ cần dán link thi vào cuối mỗi dòng`, 'success');
  };

  const handleDownloadCsvTemplate = () => {
    const header = ['Tên chuyên khoa', 'Mã', 'Đường dẫn thi'];
    const rows =
      specialties.length > 0
        ? specialties.map((s) => [s.name, s.code || '', 'https://forms.cloud.microsoft/r/...'])
        : SAMPLE_ROWS;

    const csvLines = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    // UTF-8 BOM so Microsoft Excel displays Vietnamese characters cleanly
    const blob = new Blob([`\uFEFF${csvLines}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-import-link-thi.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file mẫu Excel (.csv)', 'success');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setText(content);
      showToast(`Đã đọc file "${file.name}"`, 'success');
    };
    reader.onerror = () => {
      showToast('Không thể đọc file vừa chọn.', 'error');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleImport = async () => {
    if (parsed.length === 0) {
      showToast('Chưa có dòng hợp lệ nào để nhập.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.bulkImportExams(parsed);
      showToast(`Đã nhập ${res.inserted} link thi thành công`, 'success');
      onImported();
      onClose();
    } catch (err) {
      showToast(err.message || 'Nhập danh sách thất bại', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-import">
        <div className="modal-header">
          <h3 className="modal-title" id="import-modal-title">
            Import hàng loạt danh sách link thi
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
              Thứ tự cột: <code>Tên chuyên khoa | Mã | Đường dẫn thi</code>
            </div>
            <div className="import-template-actions">
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={handleDownloadCsvTemplate}
              >
                Tải file mẫu (.csv)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Tải lên .csv / .txt
              </button>
              {specialties.length > 0 ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleFillFromCatalog}
                >
                  Điền sẵn từ danh mục ({specialties.length})
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleFillSample}
                >
                  Chèn dữ liệu mẫu
                </button>
              )}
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
            Hỗ trợ dán trực tiếp 3 cột từ <strong>Excel / Google Sheets</strong> hoặc nhập ngăn cách bằng dấu <code>|</code>. Chuyên khoa chưa có sẽ tự động thêm vào Danh mục.
          </p>

          <textarea
            className="form-control"
            style={{ minHeight: 160, fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              'Da liễu | DALI | https://forms.cloud.microsoft/r/da-lieu\n' +
              'Cơ xương khớp | NCXK | https://forms.cloud.microsoft/r/co-xuong-khop\n' +
              'Cấp cứu | CACU | https://forms.cloud.microsoft/r/cap-cuu'
            }
          />

          <div className="import-summary-row">
            <span className="import-count-ok">
              Hợp lệ: <strong>{parsed.length}</strong> dòng
            </span>
            {skipped.length > 0 && (
              <span className="import-count-warn">
                Chưa đủ URL / sai định dạng: <strong>{skipped.length}</strong> dòng (sẽ bỏ qua)
              </span>
            )}
          </div>

          {parsed.length > 0 && (
            <div className="import-preview-wrap">
              <table className="import-preview-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>#</th>
                    <th>Tên chuyên khoa</th>
                    <th style={{ width: 110 }}>Mã</th>
                    <th>Đường dẫn thi</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.slice(0, 8).map((row, i) => (
                    <tr key={`${row.name}-${row.url}-${i}`}>
                      <td>{i + 1}</td>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.code ? <span className="exam-code">{row.code}</span> : '—'}</td>
                      <td className="import-preview-url" title={row.url}>{row.url}</td>
                    </tr>
                  ))}
                  {parsed.length > 8 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        ... và {parsed.length - 8} dòng khác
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
            {saving ? 'Đang nhập...' : `Nhập ${parsed.length > 0 ? `${parsed.length} ` : ''}link thi`}
          </button>
        </div>
      </div>
    </div>
  );
}
