import QRCode from 'qrcode';
import { resolveAssetUrl } from '../api/client';

const cache = new Map();

export async function generateQRDataUrl(text, width = 260) {
  const value = String(text || 'https://exam.congty.vn').trim();
  const key = `${value}|${width}`;
  if (cache.has(key)) return cache.get(key);
  const dataUrl = await QRCode.toDataURL(value, {
    width,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  cache.set(key, dataUrl);
  return dataUrl;
}

export async function getExamQRSource(exam, large = false) {
  if (exam?.qrMode === 'upload' && exam?.qrImageUrl) {
    return resolveAssetUrl(exam.qrImageUrl);
  }
  return generateQRDataUrl(exam?.url, large ? 420 : 180);
}
