import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from './Toast';

export function SpecialtyFormModal({ specialty, existingGroups = [], onClose, onSaved }) {
  const { showToast } = useToast();
  const [name, setName] = useState(specialty?.name || '');
  const [code, setCode] = useState(specialty?.code || '');
  const [groupName, setGroupName] = useState(specialty?.groupName || '');
  const [defaultNote, setDefaultNote] = useState(specialty?.defaultNote || '');
  const [saving, setSaving] = useState(false);

  const groupSuggestions = Array.from(
    new Set([
      'Nội khoa',
      'Ngoại khoa',
      'Sản - Nhi',
      'Chuyên khoa lẻ',
      'Cận lâm sàng',
      ...existingGroups.map((g) => (typeof g === 'string' ? g : g.name)).filter(Boolean),
    ])
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Vui lòng nhập tên chuyên khoa.', 'error');
      return;
    }

    const payload = {
      name: name.trim(),
      code: code.trim(),
      groupName: groupName.trim(),
      defaultNote: defaultNote.trim(),
      syncExams: true,
    };

    setSaving(true);
    try {
      let savedItem;
      if (specialty?.id) {
        const res = await api.updateSpecialty(specialty.id, payload);
        savedItem = res.item;
        showToast('Đã cập nhật chuyên khoa trong danh mục', 'success');
      } else {
        const res = await api.createSpecialty(payload);
        savedItem = res.item;
        showToast('Đã thêm chuyên khoa vào danh mục', 'success');
      }
      onSaved(savedItem);
      onClose();
    } catch (err) {
      showToast(err.message || 'Không thể lưu chuyên khoa', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="specialty-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="specialty-modal-title">
            {specialty?.id ? 'Chỉnh sửa chuyên khoa' : 'Thêm chuyên khoa vào danh mục'}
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
            <div className="form-grid">
              <div className="form-group span-2">
                <label className="form-label" htmlFor="spec-name">
                  Tên chuyên khoa <span className="req">*</span>
                </label>
                <input
                  id="spec-name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Nội khoa tổng quát"
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="spec-code">
                  Mã chuyên khoa
                </label>
                <input
                  id="spec-code"
                  type="text"
                  className="form-control"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="VD: CK-NOI01"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="spec-group">
                  Nhóm chuyên khoa
                </label>
                <input
                  id="spec-group"
                  type="text"
                  className="form-control"
                  list="specialty-group-suggestions"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="VD: Nội khoa"
                />
                <datalist id="specialty-group-suggestions">
                  {groupSuggestions.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="spec-note">
                  Ghi chú mặc định (tùy chọn)
                </label>
                <input
                  id="spec-note"
                  type="text"
                  className="form-control"
                  value={defaultNote}
                  onChange={(e) => setDefaultNote(e.target.value)}
                  placeholder="VD: Thời gian làm bài 90 phút"
                />
                <span className="form-hint">
                  Tự động gợi ý khi admin chọn chuyên khoa này để thêm link thi.
                </span>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : specialty?.id ? 'Cập nhật' : 'Thêm vào danh mục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
