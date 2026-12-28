import { useMemo, useState } from 'react';
import { api } from '../api/client';
import { useToast } from './Toast';

function parseLines(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const delim = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ',';
      const parts = line.split(delim).map((p) => p.trim());
      const name = parts[0] || '';
      const url = parts[1] || '';
      if (!name || !url) return null;
      return {
        name,
        url,
        groupName: parts[2] || '',
        code: parts[3] || '',
        note: parts[4] || '',
      };
    })
    .filter(Boolean);
}

export function ImportModal({ onClose, onImported }) {
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  const parsed = useMemo(() => parseLines(text), [text]);

  const handleImport = async () => {
    if (parsed.length === 0) {
      showToast('Chưa có dòng hợp lệ nào để nhập.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.bulkImportExams(parsed);
      showToast(`Đã nhập ${res.inserted} chuyên khoa vào MySQL`, 'success');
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
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="import-modal-title">
            Nhập nhanh danh sách chuyên khoa
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <p className="form-hint" style={{ marginTop: 0, marginBottom: 10, fontSize: 13 }}>
            Dán trực tiếp từ Excel / Google Sheets hoặc nhập mỗi dòng theo định dạng:
            <br />
            <code style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              Tên chuyên khoa | Đường dẫn | Nhóm | Mã khoa | Ghi chú
            </code>
          </p>
          <textarea
            className="form-control"
            style={{ minHeight: 180, fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'Nội tim mạch | https://exam.congty.vn/tim-mach | Nội khoa | CK-TM01 | Ca sáng\nNgoại thần kinh | https://exam.congty.vn/ngoai-tk | Ngoại khoa | CK-NTK02 | Ca chiều'}
          />
          <div className="form-hint" style={{ marginTop: 8, fontWeight: 600 }}>
            Phát hiện {parsed.length} dòng hợp lệ
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="btn btn-primary" disabled={saving || parsed.length === 0} onClick={handleImport}>
            {saving ? 'Đang nhập...' : 'Nhập danh sách'}
          </button>
        </div>
      </div>
    </div>
  );
}
