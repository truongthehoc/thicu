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
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg'],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME.get(file.mimetype) || '.png';
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    cb(null, `qr-${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Chỉ hỗ trợ ảnh QR định dạng PNG, JPG, WebP hoặc SVG.'));
    }
    return cb(null, true);
  },
});

function normalizeUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function removeUploadedFile(qrImageUrl) {
  if (!qrImageUrl || !qrImageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(qrImageUrl);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function formatExamRow(row) {
  return {
    id: row.id,
    specialtyId: row.specialty_id || null,
    code: row.code || '',
    name: row.name,
    groupName: row.group_name || '',
    url: row.url,
    note: row.note || '',
    qrMode: row.qr_mode,
    qrImageUrl: row.qr_image_url || '',
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function resolveSpecialtyFields(body) {
  const rawSpecId = Number(body?.specialtyId);
  if (Number.isInteger(rawSpecId) && rawSpecId > 0) {
    const [specRows] = await pool.query(
      'SELECT id, code, name, group_name, default_note FROM specialties WHERE id = ? LIMIT 1',
      [rawSpecId]
    );
    if (specRows.length === 0) {
      const err = new Error('Chuyên khoa đã chọn không còn tồn tại trong danh mục.');
      err.status = 400;
      throw err;
    }
    const spec = specRows[0];
    const customNote = String(body?.note ?? '').trim();
    return {
      specialtyId: spec.id,
      name: spec.name,
      code: spec.code || null,
      groupName: spec.group_name || null,
      note: customNote || spec.default_note || null,
    };
  }

  return {
    specialtyId: null,
    name: String(body?.name || '').trim(),
    code: String(body?.code || '').trim() || null,
    groupName: String(body?.groupName || '').trim() || null,
    note: String(body?.note || '').trim() || null,
  };
}

// Public: list specialties
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const group = String(req.query.group || '').trim();

    const conditions = [];
    const params = [];

    if (group && group !== 'all') {
      conditions.push('group_name = ?');
      params.push(group);
    }
    if (q) {
      conditions.push('(name LIKE ? OR code LIKE ? OR group_name LIKE ? OR url LIKE ? OR note LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM exams ${whereClause} ORDER BY sort_order ASC, id DESC`,
      params
    );

    const [groupRows] = await pool.query(
      `SELECT group_name, COUNT(*) AS count
       FROM exams
       WHERE group_name IS NOT NULL AND group_name <> ''
       GROUP BY group_name
       ORDER BY group_name ASC`
    );

    return res.json({
      items: rows.map(formatExamRow),
      groups: groupRows.map((g) => ({ name: g.group_name, count: Number(g.count) })),
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: create exam link
router.post('/', requireAdmin, upload.single('qrFile'), async (req, res, next) => {
  try {
    const resolved = await resolveSpecialtyFields(req.body);
    const url = normalizeUrl(req.body?.url);
    const requestedMode = req.body?.qrMode === 'upload' ? 'upload' : 'auto';

    if (!resolved.name || !url) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: 'Vui lòng chọn chuyên khoa và nhập đường dẫn thi hợp lệ.' });
    }

    const qrImageUrl = requestedMode === 'upload' && req.file ? `/uploads/${req.file.filename}` : null;
    const qrMode = qrImageUrl ? 'upload' : 'auto';

    const [result] = await pool.query(
      `INSERT INTO exams (specialty_id, code, name, group_name, url, note, qr_mode, qr_image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resolved.specialtyId,
        resolved.code,
        resolved.name,
        resolved.groupName,
        url,
        resolved.note,
        qrMode,
        qrImageUrl,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM exams WHERE id = ?', [result.insertId]);
    return res.status(201).json({ item: formatExamRow(rows[0]) });
  } catch (err) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    return next(err);
  }
});

// Admin: bulk import exam links (auto-links/creates specialties)
router.post('/bulk', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const prepared = [];

    for (const item of rawItems) {
      const name = String(item?.name || '').trim();
      const code = String(item?.code || '').trim() || null;
      const url = normalizeUrl(item?.url);
      if (!name || !url) continue;
      prepared.push({
        code,
        name,
        groupName: String(item?.groupName || '').trim() || null,
        url,
        note: String(item?.note || '').trim() || null,
      });
    }

    if (prepared.length === 0) {
      return res.status(400).json({ message: 'Không có dòng hợp lệ (cần Tên chuyên khoa và Đường dẫn thi).' });
    }

    await conn.beginTransaction();

    const validRows = [];
    for (const item of prepared) {
      // Match existing specialty by name (case-insensitive) or code, else create in catalog
      let specId = null;
      let finalCode = item.code;
      let finalName = item.name;
      let finalGroup = item.groupName;

      const [existingSpec] = await conn.query(
        'SELECT id, code, name, group_name FROM specialties WHERE LOWER(name) = LOWER(?) LIMIT 1',
        [item.name]
      );

      if (existingSpec.length > 0) {
        specId = existingSpec[0].id;
        finalName = existingSpec[0].name;
        if (!finalCode && existingSpec[0].code) finalCode = existingSpec[0].code;
        if (!finalGroup && existingSpec[0].group_name) finalGroup = existingSpec[0].group_name;
      } else {
        const [insSpec] = await conn.query(
          'INSERT INTO specialties (code, name, group_name) VALUES (?, ?, ?)',
          [finalCode, finalName, finalGroup]
        );
        specId = insSpec.insertId;
      }

      validRows.push([
        specId,
        finalCode,
        finalName,
        finalGroup,
        item.url,
        item.note,
        'auto',
        null,
      ]);
    }

    await conn.query(
      'INSERT INTO exams (specialty_id, code, name, group_name, url, note, qr_mode, qr_image_url) VALUES ?',
      [validRows]
    );
    await conn.commit();

    return res.status(201).json({ inserted: validRows.length });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: update specialty
router.put('/:id', requireAdmin, upload.single('qrFile'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: 'ID chuyên khoa không hợp lệ.' });
    }

    const [existingRows] = await pool.query('SELECT * FROM exams WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: 'Không tìm thấy chuyên khoa.' });
    }
    const existing = existingRows[0];
    const resolved = await resolveSpecialtyFields(req.body);
    const url = normalizeUrl(req.body?.url);
    const requestedMode = req.body?.qrMode === 'upload' ? 'upload' : 'auto';

    if (!resolved.name || !url) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: 'Vui lòng chọn chuyên khoa và nhập đường dẫn thi hợp lệ.' });
    }

    let nextQrMode = 'auto';
    let nextQrImageUrl = null;

    if (requestedMode === 'upload') {
      if (req.file) {
        nextQrMode = 'upload';
        nextQrImageUrl = `/uploads/${req.file.filename}`;
        if (existing.qr_image_url) removeUploadedFile(existing.qr_image_url);
      } else if (existing.qr_image_url) {
        nextQrMode = 'upload';
        nextQrImageUrl = existing.qr_image_url;
      }
    } else if (existing.qr_image_url) {
      removeUploadedFile(existing.qr_image_url);
    }

    await pool.query(
      `UPDATE exams
       SET specialty_id = ?, code = ?, name = ?, group_name = ?, url = ?, note = ?, qr_mode = ?, qr_image_url = ?
       WHERE id = ?`,
      [
        resolved.specialtyId,
        resolved.code,
        resolved.name,
        resolved.groupName,
        url,
        resolved.note,
        nextQrMode,
        nextQrImageUrl,
        id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM exams WHERE id = ?', [id]);
    return res.json({ item: formatExamRow(updatedRows[0]) });
  } catch (err) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    return next(err);
  }
});

// Admin: delete specialty
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID chuyên khoa không hợp lệ.' });
    }

    const [existingRows] = await pool.query('SELECT qr_image_url FROM exams WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy chuyên khoa.' });
    }

    await pool.query('DELETE FROM exams WHERE id = ?', [id]);
    removeUploadedFile(existingRows[0].qr_image_url);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
