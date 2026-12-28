import { useState } from 'react';
import { api } from '../api/client';
import { getTodayISO } from '../utils/date';
import { useToast } from './Toast';

export function CandidateFormModal({
  candidate,
  specialties = [],
  onClose,
  onSaved,
  onOpenBulkImport,
}) {
  const { showToast } = useToast();
  const isEditing = Boolean(candidate?.id);

  const [employeeCode, setEmployeeCode] = useState(candidate?.employeeCode || '');
  const [fullName, setFullName] = useState(candidate?.fullName || '');
  const [email, setEmail] = useState(candidate?.email || '');
  const [department, setDepartment] = useState(candidate?.department || '');
  const [specialtyName, setSpecialtyName] = useState(candidate?.specialtyName || '');
  const [examDate, setExamDate] = useState(candidate?.examDate || getTodayISO());
  const [examShift, setExamShift] = useState(candidate?.examShift || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!employeeCode.trim() || !fullName.trim() || !specialtyName.trim() || !examDate) {
      showToast('Vui lòng nhập Mã nhân viên, Họ tên, Chuyên khoa đăng ký và Ngày thi.', 'error');
      return;
    }

    const payload = {
      employeeCode: employeeCode.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      department: department.trim(),
      specialtyName: specialtyName.trim(),
      examDate,
      examShift: examShift.trim(),
    };

    setSaving(true);
    try {
      if (isEditing) {
        await api.updateCandidate(candidate.id, payload);
        showToast('Đã cập nhật thông tin thí sinh', 'success');
      } else {
        await api.createCandidate(payload);
        showToast('Đã thêm thí sinh vào danh sách thi', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err.message || 'Không thể lưu thí sinh', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cand-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 className="modal-title" id="cand-modal-title">
              {isEditing ? 'Chỉnh sửa thí sinh' : 'Thêm thí sinh mới'}
            </h3>
            {!isEditing && onOpenBulkImport && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => {
                  onClose();
                  onOpenBulkImport();
                }}
              >
                Import hàng loạt (Template)
              </button>
            )}
          </div>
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
              <div className="form-group">
                <label className="form-label" htmlFor="cand-code">
                  Mã nhân viên <span className="req">*</span>
                </label>
                <input
                  id="cand-code"
                  type="text"
                  className="form-control"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="VD: NV00123"
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cand-name">
                  Họ tên <span className="req">*</span>
                </label>
                <input
                  id="cand-name"
                  type="text"
                  className="form-control"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Văn An"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cand-email">
                  Email
                </label>
                <input
                  id="cand-email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="an.nv@benhvien.vn"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cand-dept">
                  Khoa/phòng
                </label>
                <input
                  id="cand-dept"
                  type="text"
                  className="form-control"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="VD: Khoa Nội tổng hợp"
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="cand-spec">
                  Chuyên khoa đăng ký <span className="req">*</span>
                </label>
                <input
                  id="cand-spec"
                  type="text"
                  className="form-control"
                  list="candidate-specialty-options"
                  value={specialtyName}
                  onChange={(e) => setSpecialtyName(e.target.value)}
                  placeholder="VD: Da liễu, Cấp cứu, Cơ xương khớp..."
                  required
                />
                <datalist id="candidate-specialty-options">
                  {specialties.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cand-date">
                  Ngày thi <span className="req">*</span>
                </label>
                <input
                  id="cand-date"
                  type="date"
                  className="form-control"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cand-shift">
                  Ca thi
                </label>
                <input
                  id="cand-shift"
                  type="text"
                  className="form-control"
                  list="candidate-shift-options"
                  value={examShift}
                  onChange={(e) => setExamShift(e.target.value)}
                  placeholder="VD: Ca sáng (08:00 - 09:30)"
                />
                <datalist id="candidate-shift-options">
                  <option value="Ca sáng (08:00 - 09:30)" />
                  <option value="Ca sáng (09:30 - 11:00)" />
                  <option value="Ca chiều (13:30 - 15:00)" />
                  <option value="Ca chiều (15:00 - 16:30)" />
                </datalist>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : isEditing ? 'Cập nhật' : 'Thêm thí sinh'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
