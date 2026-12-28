import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

function formatSpecialtyRow(row) {
  return {
    id: row.id,
    code: row.code || '',
    name: row.name,
    groupName: row.group_name || '',
    defaultNote: row.default_note || '',
    sortOrder: row.sort_order,
    examCount: Number(row.exam_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Public/Admin: list specialty catalog with active exam counts
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const group = String(req.query.group || '').trim();

    const conditions = [];
    const params = [];

    if (group && group !== 'all') {
      conditions.push('s.group_name = ?');
      params.push(group);
    }
    if (q) {
      conditions.push('(s.name LIKE ? OR s.code LIKE ? OR s.group_name LIKE ? OR s.default_note LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT s.*, COUNT(e.id) AS exam_count
       FROM specialties s
       LEFT JOIN exams e ON e.specialty_id = s.id
       ${whereClause}
       GROUP BY s.id
       ORDER BY s.sort_order ASC, s.name ASC, s.id DESC`,
      params
    );

    const [groupRows] = await pool.query(
      `SELECT group_name, COUNT(*) AS count
       FROM specialties
       WHERE group_name IS NOT NULL AND group_name <> ''
       GROUP BY group_name
       ORDER BY group_name ASC`
    );

    return res.json({
      items: rows.map(formatSpecialtyRow),
      groups: groupRows.map((g) => ({ name: g.group_name, count: Number(g.count) })),
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: create specialty
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const code = String(req.body?.code || '').trim() || null;
    const groupName = String(req.body?.groupName || '').trim() || null;
    const defaultNote = String(req.body?.defaultNote || '').trim() || null;
    const sortOrder = Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0;

    if (!name) {
      return res.status(400).json({ message: 'Vui lòng nhập tên chuyên khoa.' });
    }

    const [result] = await pool.query(
      `INSERT INTO specialties (code, name, group_name, default_note, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
      [code, name, groupName, defaultNote, sortOrder]
    );

    const [rows] = await pool.query(
      'SELECT s.*, 0 AS exam_count FROM specialties s WHERE s.id = ?',
      [result.insertId]
    );
    return res.status(201).json({ item: formatSpecialtyRow(rows[0]) });
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên chuyên khoa này đã tồn tại trong danh mục.' });
    }
    return next(err);
  }
});

// Admin: bulk import specialties
router.post('/bulk', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const seen = new Set();
    const validRows = [];

    for (const item of rawItems) {
      const name = String(item?.name || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      validRows.push([
        String(item?.code || '').trim() || null,
        name,
        String(item?.groupName || '').trim() || null,
        String(item?.defaultNote || '').trim() || null,
      ]);
    }

    if (validRows.length === 0) {
      return res.status(400).json({ message: 'Không có dòng chuyên khoa hợp lệ để nhập.' });
    }

    await conn.beginTransaction();
    let inserted = 0;
    let skipped = 0;

    for (const row of validRows) {
      const [resInsert] = await conn.query(
        `INSERT IGNORE INTO specialties (code, name, group_name, default_note)
         VALUES (?, ?, ?, ?)`,
        row
      );
      if (resInsert.affectedRows > 0) inserted += 1;
      else skipped += 1;
    }

    await conn.commit();
    return res.status(201).json({ inserted, skipped });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: update specialty (and sync linked exam labels)
router.put('/:id', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID chuyên khoa không hợp lệ.' });
    }

    const name = String(req.body?.name || '').trim();
    const code = String(req.body?.code || '').trim() || null;
    const groupName = String(req.body?.groupName || '').trim() || null;
    const defaultNote = String(req.body?.defaultNote || '').trim() || null;
    const sortOrder = Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0;
    const syncExams = req.body?.syncExams !== false;

    if (!name) {
      return res.status(400).json({ message: 'Vui lòng nhập tên chuyên khoa.' });
    }

    const [existing] = await conn.query('SELECT id FROM specialties WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy chuyên khoa trong danh mục.' });
    }

    await conn.beginTransaction();
    await conn.query(
      `UPDATE specialties
       SET code = ?, name = ?, group_name = ?, default_note = ?, sort_order = ?
       WHERE id = ?`,
      [code, name, groupName, defaultNote, sortOrder, id]
    );

    if (syncExams) {
      await conn.query(
        `UPDATE exams
         SET code = ?, name = ?, group_name = ?
         WHERE specialty_id = ?`,
        [code, name, groupName, id]
      );
    }

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT s.*, COUNT(e.id) AS exam_count
       FROM specialties s
       LEFT JOIN exams e ON e.specialty_id = s.id
       WHERE s.id = ?
       GROUP BY s.id`,
      [id]
    );
    return res.json({ item: formatSpecialtyRow(rows[0]) });
  } catch (err) {
    await conn.rollback();
    if (err?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên chuyên khoa này đã tồn tại trong danh mục.' });
    }
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: delete specialty from catalog (unlink exams safely)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID chuyên khoa không hợp lệ.' });
    }

    await conn.beginTransaction();
    await conn.query('UPDATE exams SET specialty_id = NULL WHERE specialty_id = ?', [id]);
    const [result] = await conn.query('DELETE FROM specialties WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Không tìm thấy chuyên khoa trong danh mục.' });
    }
    await conn.commit();
    return res.json({ deleted: true });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

export default router;
