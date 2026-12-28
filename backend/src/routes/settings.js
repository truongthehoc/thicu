import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { pool } from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg'],
  ['image/gif', '.gif'],
  ['image/x-icon', '.ico'],
  ['image/vnd.microsoft.icon', '.ico'],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME.get(file.mimetype) || '.png';
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    cb(null, `brand-logo-${unique}${ext}`);
  },
});

// Generous limit (50MB) because frontend auto-optimizes raster images to crisp 256x256 PNG
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype) || String(file.mimetype || '').startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Vui lòng chọn tệp hình ảnh hợp lệ cho Logo / Favicon.'));
  },
});

function removeUploadedFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return;
  const filename = path.basename(fileUrl);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

const DEFAULT_SETTINGS = {
  appName: 'Cổng Thi & Zoom',
  appDescription: 'Tra cứu chuyên khoa & phòng thi',
  developedBy: '',
  logoUrl: '',
};

function formatSettingsRow(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    appName: row.app_name || DEFAULT_SETTINGS.appName,
    appDescription: row.app_description ?? DEFAULT_SETTINGS.appDescription,
    developedBy: row.developed_by || '',
    logoUrl: row.logo_url || '',
    updatedAt: row.updated_at || null,
  };
}

export async function getSiteSettings() {
  try {
    const [rows] = await pool.query('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
    return formatSettingsRow(rows[0]);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

// Public: read site settings (logo, favicon, app name, description, developed by)
router.get('/', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const settings = await getSiteSettings();
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

// Admin: update site settings & logo/favicon
router.put('/', requireAdmin, upload.single('logoFile'), async (req, res, next) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
    const existing = existingRows[0] || null;

    const appName = String(req.body?.appName || '').trim() || DEFAULT_SETTINGS.appName;
    const appDescription = String(req.body?.appDescription ?? '').trim();
    const developedBy = String(req.body?.developedBy ?? '').trim();
    const removeLogo = req.body?.removeLogo === 'true' || req.body?.removeLogo === true;

    let nextLogoUrl = existing?.logo_url || null;

    if (req.file) {
      nextLogoUrl = `/uploads/${req.file.filename}`;
      if (existing?.logo_url) {
        removeUploadedFile(existing.logo_url);
      }
    } else if (removeLogo) {
      if (existing?.logo_url) {
        removeUploadedFile(existing.logo_url);
      }
      nextLogoUrl = null;
    }

    await pool.query(
      `INSERT INTO site_settings (id, app_name, app_description, developed_by, logo_url)
       VALUES (1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         app_name = VALUES(app_name),
         app_description = VALUES(app_description),
         developed_by = VALUES(developed_by),
         logo_url = VALUES(logo_url)`,
      [appName, appDescription, developedBy, nextLogoUrl]
    );

    const [updatedRows] = await pool.query('SELECT * FROM site_settings WHERE id = 1 LIMIT 1');
    return res.json({ settings: formatSettingsRow(updatedRows[0]) });
  } catch (err) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    return next(err);
  }
});

export default router;
