import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from './Toast';

export function SpecialtyBulkModal({ onClose, onImported }) {
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [importing, setImporting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const items = lines
      .map((line) => {
        // Support "MA_CK - Ten chuyen khoa" or "MA_CK | Ten chuyen khoa" or plain "Ten chuyen khoa"
        if (line.includes('|')) {
          const [first, ...rest] = line.split('|').map((p) => p.trim());
          const joined = rest.join(' - ').trim();
          return joined ? { code: first, name: joined } : { code: '', name: first };
        }
        const dashMatch = line.match(/^([^\s-]+(?:-[^\s-]+)*)\s+-\s+(.+)$/);
        if (dashMatch) {
          return { code: dashMatch[1].trim(), name: dashMatch[2].trim() };
        }
        return { code: '', name: line };
      })
      .filter((item) => item.name);

    if (items.length === 0) {
      showToast('Vui lòng nhập ít nhất 1 dòng chuyên khoa.', 'error');
      return;
    }

    setImporting(true);
    try {
      const res = await api.bulkImportSpecialties(items);
      const skipMsg = res.skipped > 0 ? ` (bỏ qua ${res.skipped} mục trùng tên)` : '';
      showToast(`Đã thêm ${res.inserted} chuyên khoa${skipMsg}`, 'success');
      onImported();
      onClose();
    } catch (err) {
      showToast(err.message || 'Nhập danh mục thất bại', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spec-bulk-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="spec-bulk-title">
            Nhập nhanh danh mục chuyên khoa
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="spec-bulk-text">
                Mỗi dòng 1 chuyên khoa theo định dạng:
              </label>
              <div className="form-hint" style={{ marginBottom: 6 }}>
                <code>Mã chuyên khoa - Tên chuyên khoa</code> (hoặc chỉ cần gõ <code>Tên chuyên khoa</code>)
              </div>
              <textarea
                id="spec-bulk-text"
                className="form-control"
                style={{ minHeight: 180, fontFamily: 'var(--font-mono)', fontSize: 13 }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  'CK-NOI01 - Nội khoa tổng quát\n' +
                  'CK-TIM02 - Tim mạch can thiệp\n' +
                  'CK-TMH - Tai Mũi Họng'
                }
                autoFocus
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={importing}>
              {importing ? 'Đang nhập...' : 'Nhập danh mục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
