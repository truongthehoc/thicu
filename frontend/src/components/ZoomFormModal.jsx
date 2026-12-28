import { useMemo, useState } from 'react';
import { api } from '../api/client';
import { formatDateVN, getTodayISO } from '../utils/date';
import { useToast } from './Toast';

function countDaysInclusive(startISO, endISO) {
  if (!startISO || !endISO) return 0;
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.floor((end - start) / 86400000) + 1;
}

export function ZoomFormModal({ zoom, onClose, onSaved }) {
  const { showToast } = useToast();
  const isEditing = Boolean(zoom?.id);
  const today = getTodayISO();

  const [title, setTitle] = useState(zoom?.title || '');
  const [date, setDate] = useState(zoom?.date || today);
  const [endDate, setEndDate] = useState(zoom?.date || today);
  const [startTime, setStartTime] = useState(zoom?.startTime || '08:00');
  const [endTime, setEndTime] = useState(zoom?.endTime || '11:30');
  const [url, setUrl] = useState(zoom?.url || '');
  const [meetingId, setMeetingId] = useState(zoom?.meetingId || '');
  const [passcode, setPasscode] = useState(zoom?.passcode || '');
  const [note, setNote] = useState(zoom?.note || '');
  const [isPinned, setIsPinned] = useState(Boolean(zoom?.isPinned));
  const [saving, setSaving] = useState(false);

  const dayCount = useMemo(
    () => (isEditing ? 1 : countDaysInclusive(date, endDate)),
    [isEditing, date, endDate]
  );

  const handleStartDateChange = (nextStart) => {
    setDate(nextStart);
    if (!isEditing && (!endDate || endDate < nextStart)) {
      setEndDate(nextStart);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date || !url.trim()) {
      showToast('Vui lòng nhập tên phòng, ngày và đường dẫn Zoom.', 'error');
      return;
    }
    if (!isEditing) {
      if (!endDate || endDate < date) {
        showToast('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.', 'error');
        return;
      }
      if (dayCount > 90) {
        showToast('Chỉ hỗ trợ lặp tối đa 90 ngày mỗi lần tạo.', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        date,
        ...(isEditing ? {} : { endDate }),
        startTime,
        endTime,
        url: url.trim(),
        meetingId: meetingId.trim(),
        passcode: passcode.trim(),
        note: note.trim(),
        isPinned,
      };
      if (isEditing) {
        await api.updateZoom(zoom.id, payload);
        showToast('Đã cập nhật lịch Zoom', 'success');
      } else {
        const res = await api.createZoom(payload);
        const total = res.createdCount || 1;
        if (total > 1) {
          showToast(
            `Đã tạo ${total} buổi Zoom (${formatDateVN(date)} – ${formatDateVN(endDate)})`,
            'success'
          );
        } else {
          showToast('Đã thêm lịch Zoom mới', 'success');
        }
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
            {isEditing ? 'Chỉnh sửa lịch Zoom' : 'Thêm lịch Zoom mới'}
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

              {isEditing ? (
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
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="zoom-date">
                      Từ ngày <span className="req">*</span>
                    </label>
                    <input
                      id="zoom-date"
                      type="date"
                      className="form-control"
                      value={date}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="zoom-end-date">
                      Đến ngày <span className="req">*</span>
                    </label>
                    <input
                      id="zoom-end-date"
                      type="date"
                      className="form-control"
                      value={endDate}
                      min={date}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>

                  {dayCount > 0 && (
                    <div className="form-group span-2">
                      <div className="selected-spec-pill" style={{ marginTop: 0 }}>
                        <span className="selected-spec-name">
                          {dayCount === 1
                            ? `Tạo 1 buổi vào ngày ${formatDateVN(date)}`
                            : `Lặp lại mỗi ngày: tự động tạo ${dayCount} buổi từ ${formatDateVN(date)} đến ${formatDateVN(endDate)}`}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className={isEditing ? 'form-group' : 'form-group span-2'} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label" htmlFor="zoom-start">
                    Giờ bắt đầu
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
                    Giờ kết thúc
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
            <button type="submit" className="btn btn-primary" disabled={saving || dayCount === 0}>
              {saving
                ? 'Đang lưu...'
                : !isEditing && dayCount > 1
                  ? `Tạo ${dayCount} buổi Zoom`
                  : 'Lưu lịch Zoom'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
