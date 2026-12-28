import { useEffect, useState } from 'react';
import { getExamQRSource } from '../utils/qr';

export function QRImage({ exam, large = false, className = '', alt = '' }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let active = true;
    getExamQRSource(exam, large)
      .then((dataUrl) => {
        if (active) setSrc(dataUrl);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [exam?.url, exam?.qrMode, exam?.qrImageUrl, large]);

  if (!src) {
    return <div className={className} style={{ background: '#f8fafc' }} />;
  }
  return <img src={src} alt={alt || `Mã QR ${exam?.name || ''}`} className={className} />;
}
