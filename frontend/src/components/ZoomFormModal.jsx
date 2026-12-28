import { useState } from 'react';
import { api } from '../api/client';
import { getTodayISO } from '../utils/date';
import { useToast } from './Toast';

export function ZoomFormModal({ zoom, onClose, onSaved }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState(zoom?.title || '');
  const [date, setDate] = useState(zoom?.date || getTodayISO());
  const [startTime, setStartTime] = useState(zoom?.startTime || '08:00');
  const [endTime, setEndTime] = useState(zoom?.endTime || '11:30');
  const [url, setUrl] = useState(zoom?.url || '');
  const [meetingId, setMeetingId] = useState(zoom?.meetingId || '');
  const [passcode, setPasscode] = useState(zoom?.passcode || '');
  const [note, setNote] = useState(zoom?.note || '');
  const [isPinned, setIsPinned] = useState(Boolean(zoom?.isPinned));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date || !url.trim()) {
      showToast('Vui lòng nhập tên phòng, ngày và đường dẫn Zoom.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        date,
        startTime,
        endTime,
        url: url.trim(),
        meetingId: meetingId.trim(),
        passcode: passcode.trim(),
        note: note.trim(),
        isPinned,
      };
      if (zoom?.id) {
        await api.updateZoom(zoom.id, payload);
        showToast('Đã cập nhật lịch Zoom', 'success');
      } else {
        await api.createZoom(payload);
        showToast('Đã thêm lịch Zoom mới', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err.message || 'Không thể lưu lịch Zoom', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zoom-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="zoom-modal-title">
            {zoom?.id ? 'Chỉnh sửa lịch Zoom' : 'Thêm lịch Zoom mới'}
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
                <label className="form-label" htmlFor="zoom-title">
                  Tên phòng / Buổi Zoom <span className="req">*</span>
                </label>
                <input
                  id="zoom-title"
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Phòng Zoom Giám sát thi — Ca Sáng"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="zoom-date">
                  Ngày diễn ra <span className="req">*</span>
                </label>
                <input
                  id="zoom-date"
                  type="date"
                  className="form-control"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label className="form-label" htmlFor="zoom-start">
                    Bắt đầu
                  </label>
                  <input
                    id="zoom-start"
                    type="time"
                    className="form-control"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="zoom-end">
                    Kết thúc
                  </label>
                  <input
                    id="zoom-end"
                    type="time"
                    className="form-control"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="zoom-url">
                  Đường dẫn Zoom <span className="req">*</span>
                </label>
                <input
                  id="zoom-url"
                  type="url"
                  className="form-control"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://zoom.us/j/1234567890"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="zoom-meeting-id">
                  Meeting ID
                </label>
                <input
                  id="zoom-meeting-id"
                  type="text"
                  className="form-control"
                  value={meetingId}
                  onChange={(e) => setMeetingId(e.target.value)}
                  placeholder="VD: 842 1903 4421"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="zoom-passcode">
                  Passcode
                </label>
                <input
                  id="zoom-passcode"
                  type="text"
                  className="form-control"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="VD: 202688"
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="zoom-note">
                  Ghi chú / Hướng dẫn
                </label>
                <textarea
                  id="zoom-note"
                  className="form-control"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Thí sinh vào phòng trước 15 phút, bật camera liên tục..."
                />
              </div>

              <div className="form-group span-2">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  <span>Ghim ưu tiên hiển thị đầu tiên trên Dashboard</span>
                </label>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu lịch Zoom'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
