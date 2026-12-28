import { useEffect } from 'react';
import { QRImage } from './QRImage';
import { getExamQRSource } from '../utils/qr';
import { copyToClipboard } from '../utils/date';
import { useToast } from './Toast';

export function QRLightbox({ exam, onClose }) {
  const { showToast } = useToast();

  useEffect(() => {
    if (!exam) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exam, onClose]);

  if (!exam) return null;

  const handleCopy = async () => {
    await copyToClipboard(exam.url);
    showToast('Đã sao chép đường dẫn thi', 'success');
  };

  const handleDownload = async () => {
    const src = await getExamQRSource(exam, true);
    const a = document.createElement('a');
    a.href = src;
    const slug = (exam.code || exam.name || 'exam').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    a.download = `qr-${slug}.png`;
    a.click();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-qr">
        <div className="modal-header">
          <h3 className="modal-title" id="qr-modal-title">
            {exam.name}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            {exam.groupName && <span className="badge badge-group">{exam.groupName}</span>}
            {exam.code && <span className="exam-code">{exam.code}</span>}
          </div>

          <div className="qr-lightbox-frame">
            <QRImage exam={exam} large className="qr-lightbox-img" alt={`Mã QR phóng to - ${exam.name}`} />
          </div>

          <a href={exam.url} target="_blank" rel="noopener noreferrer" className="qr-lightbox-url">
            {exam.url}
          </a>

          <div className="qr-lightbox-actions">
            <a href={exam.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <span>Mở link thi</span>
            </a>
            <button type="button" className="btn btn-outline" onClick={handleCopy}>
              <span>Sao chép link</span>
            </button>
            <button type="button" className="btn btn-soft" onClick={handleDownload}>
              <span>Tải ảnh QR</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
