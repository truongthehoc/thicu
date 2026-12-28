/**
 * Automatically optimizes any uploaded logo image (no matter how large the original file is)
 * into a crisp, lightweight PNG preserving its natural aspect ratio & transparency
 * (scaled down to maxDimension px on the longest edge).
 * SVG files are preserved as-is since they are already resolution-independent vectors.
 */
export async function optimizeLogoFile(file, maxDimension = 512) {
  if (!file) return null;

  // Keep SVG vectors untouched (already tiny and infinitely sharp)
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '')) {
    return {
      file,
      originalSize: file.size,
      optimizedSize: file.size,
      optimized: false,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh để tối ưu.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || maxDimension;
    const srcH = img.naturalHeight || img.height || maxDimension;

    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const drawW = Math.max(1, Math.round(srcW * scale));
    const drawH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = drawW;
    canvas.height = drawH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.clearRect(0, 0, drawW, drawH);
    ctx.drawImage(img, 0, 0, drawW, drawH);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Không thể nén ảnh logo.'))),
        'image/png'
      );
    });

    const baseName = (file.name || 'logo').replace(/\.[^.]+$/, '');
    const optimizedFile = new File([blob], `${baseName}-optimized.png`, {
      type: 'image/png',
    });

    return {
      file: optimizedFile,
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      optimized: true,
      dimensions: `${srcW}×${srcH} → ${drawW}×${drawH}`,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
