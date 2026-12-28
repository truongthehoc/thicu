import { useEffect, useMemo, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';
import { generateQRDataUrl } from '../utils/qr';
import { useToast } from './Toast';

export function ExamFormModal({
  exam,
  specialties = [],
  preselectedSpecialtyId = null,
  onClose,
  onSaved,
  onSpecialtyCreated,
}) {
  const { showToast } = useToast();

  // Determine initial specialty match (by specialtyId or exact name match)
  const initialSpecialtyId = useMemo(() => {
    if (preselectedSpecialtyId) return String(preselectedSpecialtyId);
    if (exam?.specialtyId) return String(exam.specialtyId);
    if (exam?.name) {
      const matched = specialties.find(
        (s) => s.name.trim().toLowerCase() === exam.name.trim().toLowerCase()
      );
      if (matched) return String(matched.id);
    }
    return '';
  }, [exam, preselectedSpecialtyId, specialties]);

  const [useManual, setUseManual] = useState(
    specialties.length === 0 || (Boolean(exam?.id) && !initialSpecialtyId)
  );
  const [specialtyId, setSpecialtyId] = useState(initialSpecialtyId);
  const [specFilter, setSpecFilter] = useState('');

  // Quick-add specialty inline inside modal
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickCode, setQuickCode] = useState('');
  const [quickGroup, setQuickGroup] = useState('');
  const [creatingSpec, setCreatingSpec] = useState(false);

  // Manual fallback fields
  const [name, setName] = useState(exam?.name || '');
  const [code, setCode] = useState(exam?.code || '');
  const [groupName, setGroupName] = useState(exam?.groupName || '');

  // Core exam link fields
  const [url, setUrl] = useState(exam?.url || '');
  const [note, setNote] = useState(() => {
    if (exam?.note) return exam.note;
    if (preselectedSpecialtyId) {
      const found = specialties.find((s) => String(s.id) === String(preselectedSpecialtyId));
      return found?.defaultNote || '';
    }
    return '';
  });
  const [qrMode, setQrMode] = useState(
    exam?.qrMode === 'upload' && exam?.qrImageUrl ? 'upload' : 'auto'
  );
  const [qrFile, setQrFile] = useState(null);
  const [previewSrc, setPreviewSrc] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedSpecialty = useMemo(
    () => specialties.find((s) => String(s.id) === String(specialtyId)) || null,
    [specialties, specialtyId]
  );

  const filteredSpecialties = useMemo(() => {
    const q = specFilter.trim().toLowerCase();
    if (!q) return specialties;
    return specialties.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q) ||
        (s.groupName || '').toLowerCase().includes(q)
    );
  }, [specialties, specFilter]);

  const groupedSpecialties = useMemo(() => {
    const map = new Map();
    filteredSpecialties.forEach((s) => {
      const grp = s.groupName || 'Chưa phân nhóm';
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp).push(s);
    });
    return Array.from(map.entries());
  }, [filteredSpecialties]);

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
      setPreviewSrc('');
      return undefined;
    }
    generateQRDataUrl(url || 'https://2026.qastories.com', 180)
      .then((src) => {
        if (active) setPreviewSrc(src);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrMode, qrFile, exam?.qrImageUrl, url]);

  const handleSpecialtyChange = (nextId) => {
    setSpecialtyId(nextId);
    const found = specialties.find((s) => String(s.id) === String(nextId));
    if (found && !exam?.id && !note.trim() && found.defaultNote) {
      setNote(found.defaultNote);
    }
  };

  const handleQuickCreateSpecialty = async () => {
    if (!quickName.trim()) {
      showToast('Vui lòng nhập tên chuyên khoa mới.', 'error');
      return;
    }
    setCreatingSpec(true);
    try {
      const res = await api.createSpecialty({
        name: quickName.trim(),
        code: quickCode.trim(),
        groupName: quickGroup.trim(),
      });
      const created = res.item;
      if (onSpecialtyCreated) onSpecialtyCreated(created);
      setSpecialtyId(String(created.id));
      setUseManual(false);
      setShowQuickAdd(false);
      setQuickName('');
      setQuickCode('');
      setQuickGroup('');
      showToast(`Đã thêm "${created.name}" vào danh mục`, 'success');
    } catch (err) {
      showToast(err.message || 'Không thể tạo chuyên khoa', 'error');
    } finally {
      setCreatingSpec(false);
    }
  };

  // Allow Ctrl+V pasting a QR screenshot directly inside the modal
  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          setQrMode('upload');
          setQrFile(file);
          showToast('Đã dán ảnh QR từ bộ nhớ tạm', 'success');
          break;
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) {
      showToast('Vui lòng dán đường dẫn thi (URL).', 'error');
      return;
    }
    if (!useManual && !specialtyId) {
      showToast('Vui lòng chọn chuyên khoa từ danh mục.', 'error');
      return;
    }
    if (useManual && !name.trim()) {
      showToast('Vui lòng nhập tên chuyên khoa.', 'error');
      return;
    }

    const formData = new FormData();
    if (!useManual && specialtyId) {
      formData.append('specialtyId', specialtyId);
    } else {
      formData.append('name', name.trim());
      formData.append('code', code.trim());
      formData.append('groupName', groupName.trim());
    }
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
        showToast('Đã cập nhật link thi', 'success');
      } else {
        await api.createExam(formData);
        showToast('Đã thêm link thi mới', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err.message || 'Không thể lưu link thi', 'error');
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
      onPaste={handlePaste}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title" id="exam-modal-title">
            {exam?.id ? 'Chỉnh sửa link thi' : 'Thêm link thi mới'}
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
              {/* Specialty Selection */}
              <div className="form-group span-2">
                <div className="form-label-row">
                  <label className="form-label" htmlFor="exam-specialty">
                    Chuyên khoa <span className="req">*</span>
                  </label>
                  <div className="form-label-actions">
                    {!useManual && (
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={() => setShowQuickAdd((v) => !v)}
                      >
                        {showQuickAdd ? 'Đóng thêm nhanh' : '+ Thêm nhanh chuyên khoa'}
                      </button>
                    )}
                    {specialties.length > 0 && (
                      <button
                        type="button"
                        className="text-link-btn is-muted"
                        onClick={() => {
                          setUseManual((v) => !v);
                          setShowQuickAdd(false);
                        }}
                      >
                        {useManual ? 'Chọn từ danh mục' : 'Nhập tay'}
                      </button>
                    )}
                  </div>
                </div>

                {!useManual ? (
                  <>
                    {specialties.length > 8 && (
                      <input
                        type="search"
                        className="form-control"
                        style={{ marginBottom: 6, padding: '7px 10px', fontSize: 13 }}
                        placeholder="Gõ nhanh để lọc chuyên khoa..."
                        value={specFilter}
                        onChange={(e) => setSpecFilter(e.target.value)}
                      />
                    )}
                    <select
                      id="exam-specialty"
                      className="form-control"
                      value={specialtyId}
                      onChange={(e) => handleSpecialtyChange(e.target.value)}
                      required
                    >
                      <option value="">-- Chọn chuyên khoa trong danh mục --</option>
                      {groupedSpecialties.map(([groupLabel, items]) => (
                        <optgroup key={groupLabel} label={groupLabel}>
                          {items.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                              {s.code ? ` (${s.code})` : ''}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>

                    {selectedSpecialty && (
                      <div className="selected-spec-pill">
                        <span className="selected-spec-name">{selectedSpecialty.name}</span>
                        {selectedSpecialty.code && (
                          <span className="exam-code">{selectedSpecialty.code}</span>
                        )}
                        {selectedSpecialty.groupName && (
                          <span className="badge badge-group">{selectedSpecialty.groupName}</span>
                        )}
                      </div>
                    )}

                    {showQuickAdd && (
                      <div className="quick-add-box">
                        <div className="quick-add-title">Thêm nhanh vào Danh mục chuyên khoa</div>
                        <div className="form-grid" style={{ gap: 10 }}>
                          <div className="form-group span-2">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Tên chuyên khoa *"
                              value={quickName}
                              onChange={(e) => setQuickName(e.target.value)}
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Mã CK (VD: CK-NOI01)"
                              value={quickCode}
                              onChange={(e) => setQuickCode(e.target.value)}
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Nhóm (VD: Nội khoa)"
                              value={quickGroup}
                              onChange={(e) => setQuickGroup(e.target.value)}
                            />
                          </div>
                        </div>
                        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setShowQuickAdd(false)}
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={handleQuickCreateSpecialty}
                            disabled={creatingSpec}
                          >
                            {creatingSpec ? 'Đang thêm...' : 'Lưu & Chọn luôn'}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="form-grid" style={{ marginTop: 4 }}>
                    <div className="form-group span-2">
                      <input
                        id="exam-name"
                        type="text"
                        className="form-control"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Tên chuyên khoa *"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        className="form-control"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Mã chuyên khoa"
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        className="form-control"
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="Nhóm chuyên khoa"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Exam Link URL */}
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
                  placeholder="Dán link bài thi vào đây (https://...)"
                  required
                />
              </div>

              {/* QR Code (Optional Upload / Paste) */}
              <div className="form-group span-2">
                <span className="form-label">Mã QR bài thi (tùy chọn)</span>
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
                    Tải / Dán ảnh QR có sẵn
                  </button>
                </div>

                <div className="qr-config-box">
                  <div className="qr-preview-box">
                    {previewSrc ? (
                      <img src={previewSrc} alt="Xem trước mã QR" />
                    ) : (
                      <span className="form-hint" style={{ fontSize: 11, textAlign: 'center', padding: 6 }}>
                        Chưa có ảnh QR
                      </span>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {qrMode === 'auto' ? (
                      <div className="form-hint">
                        Mặc định tự tạo mã QR sắc nét từ đường dẫn thi. Nếu có sẵn ảnh QR riêng, bạn có thể nhấn <strong>Ctrl+V</strong> để dán trực tiếp.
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
                          Chọn file ảnh hoặc nhấn <strong>Ctrl+V</strong> để dán ảnh QR (tối đa 2MB).
                          {qrFile && (
                            <span style={{ display: 'block', color: 'var(--success)', marginTop: 2 }}>
                              Đã chọn: {qrFile.name || 'Ảnh từ clipboard'}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional note */}
              <div className="form-group span-2">
                <label className="form-label" htmlFor="exam-note">
                  Ghi chú / Ca thi (tùy chọn)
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
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : exam?.id ? 'Cập nhật link thi' : 'Lưu link thi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
