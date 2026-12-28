import { useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';
import { generateQRDataUrl } from '../utils/qr';
import { useToast } from './Toast';

export function ExamFormModal({ exam, onClose, onSaved }) {
  const { showToast } = useToast();
  const [name, setName] = useState(exam?.name || '');
  const [code, setCode] = useState(exam?.code || '');
  const [groupName, setGroupName] = useState(exam?.groupName || '');
  const [url, setUrl] = useState(exam?.url || '');
  const [note, setNote] = useState(exam?.note || '');
  const [qrMode, setQrMode] = useState(exam?.qrMode === 'upload' && exam?.qrImageUrl ? 'upload' : 'auto');
  const [qrFile, setQrFile] = useState(null);
  const [previewSrc, setPreviewSrc] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (qrMode === 'upload') {
      if (qrFile) {
        const objectUrl = URL.createObjectURL(qrFile);
        setPreviewSrc(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
      }
      if (exam?.qrImageUrl) {
        setPreviewSrc(resolveAssetUrl(exam.qrImageUrl));
        return undefined;
      }
    }
    generateQRDataUrl(url || 'https://exam.congty.vn', 180)
      .then((src) => {
        if (active) setPreviewSrc(src);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrMode, qrFile, exam?.qrImageUrl, url]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      showToast('Vui lòng nhập tên chuyên khoa và đường dẫn thi.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('code', code.trim());
    formData.append('groupName', groupName.trim());
    formData.append('url', url.trim());
    formData.append('note', note.trim());
    formData.append('qrMode', qrMode);
    if (qrMode === 'upload' && qrFile) {
      formData.append('qrFile', qrFile);
    }

    setSaving(true);
    try {
      if (exam?.id) {
        await api.updateExam(exam.id, formData);
        showToast('Đã cập nhật chuyên khoa', 'success');
      } else {
        await api.createExam(formData);
        showToast('Đã thêm chuyên khoa mới', 'success');
      }
      onSaved();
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
      aria-labelledby="exam-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="exam-modal-title">
            {exam?.id ? 'Chỉnh sửa chuyên khoa' : 'Thêm chuyên khoa mới'}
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
                <label className="form-label" htmlFor="exam-name">
                  Tên chuyên khoa <span className="req">*</span>
                </label>
                <input
                  id="exam-name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Nội khoa tổng quát"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="exam-code">
                  Mã chuyên khoa
                </label>
                <input
                  id="exam-code"
                  type="text"
                  className="form-control"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="VD: CK-NOI01"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="exam-group">
                  Nhóm chuyên khoa
                </label>
                <input
                  id="exam-group"
                  type="text"
                  className="form-control"
                  list="group-suggestions"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="VD: Nội khoa"
                />
                <datalist id="group-suggestions">
                  <option value="Nội khoa" />
                  <option value="Ngoại khoa" />
                  <option value="Sản - Nhi" />
                  <option value="Chuyên khoa lẻ" />
                  <option value="Cận lâm sàng" />
                </datalist>
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="exam-url">
                  Đường dẫn thi (URL) <span className="req">*</span>
                </label>
                <input
                  id="exam-url"
                  type="url"
                  className="form-control"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://exam.congty.vn/thi/noi-khoa"
                  required
                />
              </div>

              <div className="form-group span-2">
                <label className="form-label" htmlFor="exam-note">
                  Ghi chú / Khung giờ thi
                </label>
                <input
                  id="exam-note"
                  type="text"
                  className="form-control"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Ca sáng 08:30 - 10:00 • Phòng 102"
                />
              </div>

              <div className="form-group span-2">
                <span className="form-label">Mã QR bài thi</span>
                <div className="qr-source-tabs">
                  <button
                    type="button"
                    className={`qr-source-tab${qrMode === 'auto' ? ' is-active' : ''}`}
                    onClick={() => setQrMode('auto')}
                  >
                    Tự động tạo từ URL
                  </button>
                  <button
                    type="button"
                    className={`qr-source-tab${qrMode === 'upload' ? ' is-active' : ''}`}
                    onClick={() => setQrMode('upload')}
                  >
                    Tải ảnh QR có sẵn
                  </button>
                </div>

                <div className="qr-config-box">
                  <div className="qr-preview-box">
                    {previewSrc && <img src={previewSrc} alt="Xem trước mã QR" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {qrMode === 'auto' ? (
                      <div className="form-hint">
                        Mã QR được sinh tự động và sắc nét từ đường dẫn thi, phóng to quét tốt trên mọi điện thoại.
                      </div>
                    ) : (
                      <>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="form-control"
                          style={{ padding: 6, fontSize: 13 }}
                          onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                        />
                        <div className="form-hint" style={{ marginTop: 6 }}>
                          Ảnh QR sẽ được lưu trên máy chủ (tối đa 2MB).
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu chuyên khoa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
