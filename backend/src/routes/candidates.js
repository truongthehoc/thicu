import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

function getDefaultTodayISO() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function normalizeDateISO(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const [, y, mo, d] = m;
    const yy = Number(y);
    const mm = Number(mo);
    const dd = Number(d);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 && yy >= 2000 && yy <= 2100) {
      return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return '';
  }

  // DD/MM/YYYY or DD-MM-YYYY (common in Vietnamese Excel)
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    const yy = Number(y);
    const mm = Number(mo);
    const dd = Number(d);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 && yy >= 2000 && yy <= 2100) {
      return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return '';
  }

  return '';
}

function formatCandidateRow(row) {
  return {
    id: row.id,
    employeeCode: row.employee_code || '',
    fullName: row.full_name || '',
    email: row.email || '',
    department: row.department || '',
    specialtyName: row.specialty_name || '',
    examDate: String(row.exam_date || '').slice(0, 10),
    examShift: row.exam_shift || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Public: list exam candidates with date/search/specialty/shift filters + date breakdown
router.get('/', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    const today = normalizeDateISO(req.query.today) || getDefaultTodayISO();
    const rawDate = String(req.query.date || '').trim();
    const filterDate = rawDate && rawDate !== 'all' ? normalizeDateISO(rawDate) : '';
    const q = String(req.query.q || '').trim();
    const specialty = String(req.query.specialty || '').trim();
    const shift = String(req.query.shift || '').trim();

    const conditions = [];
    const params = [];

    if (filterDate) {
      conditions.push('exam_date = ?');
      params.push(filterDate);
    }
    if (specialty && specialty !== 'all') {
      conditions.push('specialty_name = ?');
      params.push(specialty);
    }
    if (shift && shift !== 'all') {
      conditions.push('exam_shift = ?');
      params.push(shift);
    }
    if (q) {
      conditions.push(
        '(employee_code LIKE ? OR full_name LIKE ? OR email LIKE ? OR department LIKE ? OR specialty_name LIKE ? OR exam_shift LIKE ?)'
      );
      const like = `%${q}%`;
      params.push(like, like, like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT * FROM exam_candidates ${whereClause}
       ORDER BY exam_date ASC, exam_shift ASC, specialty_name ASC, full_name ASC, id ASC`,
      params
    );

    const [dateRows] = await pool.query(
      `SELECT exam_date, COUNT(*) AS count
       FROM exam_candidates
       GROUP BY exam_date
       ORDER BY exam_date ASC`
    );

    const [specRows] = await pool.query(
      `SELECT specialty_name, COUNT(*) AS count
       FROM exam_candidates
       WHERE specialty_name IS NOT NULL AND specialty_name <> ''
       GROUP BY specialty_name
       ORDER BY specialty_name ASC`
    );

    const [shiftRows] = await pool.query(
      `SELECT exam_shift, COUNT(*) AS count
       FROM exam_candidates
       WHERE exam_shift IS NOT NULL AND exam_shift <> ''
       GROUP BY exam_shift
       ORDER BY exam_shift ASC`
    );

    const dates = dateRows.map((r) => ({
      date: String(r.exam_date).slice(0, 10),
      count: Number(r.count),
    }));

    const summary = dates.reduce(
      (acc, d) => {
        acc.total += d.count;
        if (d.date === today) acc.today += d.count;
        else if (d.date > today) acc.upcoming += d.count;
        else acc.past += d.count;
        return acc;
      },
      { total: 0, today: 0, upcoming: 0, past: 0, dateCount: dates.length }
    );

    return res.json({
      today,
      items: rows.map(formatCandidateRow),
      dates,
      specialties: specRows.map((r) => ({ name: r.specialty_name, count: Number(r.count) })),
      shifts: shiftRows.map((r) => ({ name: r.exam_shift, count: Number(r.count) })),
      summary,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: create single candidate
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const employeeCode = String(req.body?.employeeCode || '').trim();
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim() || null;
    const department = String(req.body?.department || '').trim() || null;
    const specialtyName = String(req.body?.specialtyName || '').trim();
    const examDate = normalizeDateISO(req.body?.examDate);
    const examShift = String(req.body?.examShift || '').trim() || null;

    if (!employeeCode || !fullName || !specialtyName || !examDate) {
      return res.status(400).json({
        message: 'Vui lòng nhập đầy đủ Mã nhân viên, Họ tên, Chuyên khoa đăng ký và Ngày thi hợp lệ.',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO exam_candidates
       (employee_code, full_name, email, department, specialty_name, exam_date, exam_shift)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [employeeCode, fullName, email, department, specialtyName, examDate, examShift]
    );

    const [rows] = await pool.query('SELECT * FROM exam_candidates WHERE id = ?', [result.insertId]);
    return res.status(201).json({ item: formatCandidateRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// Admin: bulk import candidates from template
router.post('/bulk', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const replaceDates = Boolean(req.body?.replaceDates);

    const validRows = [];
    const affectedDates = new Set();

    for (const item of rawItems) {
      const employeeCode = String(item?.employeeCode || '').trim();
      const fullName = String(item?.fullName || '').trim();
      const email = String(item?.email || '').trim() || null;
      const department = String(item?.department || '').trim() || null;
      const specialtyName = String(item?.specialtyName || '').trim();
      const examDate = normalizeDateISO(item?.examDate);
      const examShift = String(item?.examShift || '').trim() || null;

      if (!employeeCode || !fullName || !specialtyName || !examDate) continue;

      affectedDates.add(examDate);
      validRows.push([
        employeeCode,
        fullName,
        email,
        department,
        specialtyName,
        examDate,
        examShift,
      ]);
    }

    if (validRows.length === 0) {
      return res.status(400).json({
        message: 'Không có dòng thí sinh hợp lệ (cần Mã NV, Họ tên, Chuyên khoa đăng ký và Ngày thi).',
      });
    }

    await conn.beginTransaction();

    if (replaceDates && affectedDates.size > 0) {
      await conn.query('DELETE FROM exam_candidates WHERE exam_date IN (?)', [
        Array.from(affectedDates),
      ]);
    }

    // Insert in chunks of 500 to support large Excel rosters cleanly
    const chunkSize = 500;
    for (let i = 0; i < validRows.length; i += chunkSize) {
      const chunk = validRows.slice(i, i + chunkSize);
      await conn.query(
        `INSERT INTO exam_candidates
         (employee_code, full_name, email, department, specialty_name, exam_date, exam_shift)
         VALUES ?`,
        [chunk]
      );
    }

    await conn.commit();

    return res.status(201).json({
      inserted: validRows.length,
      skipped: rawItems.length - validRows.length,
      dates: Array.from(affectedDates).sort(),
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: update candidate
router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID thí sinh không hợp lệ.' });
    }

    const employeeCode = String(req.body?.employeeCode || '').trim();
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim() || null;
    const department = String(req.body?.department || '').trim() || null;
    const specialtyName = String(req.body?.specialtyName || '').trim();
    const examDate = normalizeDateISO(req.body?.examDate);
    const examShift = String(req.body?.examShift || '').trim() || null;

    if (!employeeCode || !fullName || !specialtyName || !examDate) {
      return res.status(400).json({
        message: 'Vui lòng nhập đầy đủ Mã nhân viên, Họ tên, Chuyên khoa đăng ký và Ngày thi hợp lệ.',
      });
    }

    const [result] = await pool.query(
      `UPDATE exam_candidates
       SET employee_code = ?, full_name = ?, email = ?, department = ?, specialty_name = ?, exam_date = ?, exam_shift = ?
       WHERE id = ?`,
      [employeeCode, fullName, email, department, specialtyName, examDate, examShift, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy thí sinh.' });
    }

    const [rows] = await pool.query('SELECT * FROM exam_candidates WHERE id = ?', [id]);
    return res.json({ item: formatCandidateRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// Admin: delete single candidate
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID thí sinh không hợp lệ.' });
    }
    const [result] = await pool.query('DELETE FROM exam_candidates WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy thí sinh.' });
    }
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// Admin: delete candidates by date or all
router.delete('/', requireAdmin, async (req, res, next) => {
  try {
    const date = normalizeDateISO(req.query.date);
    const clearAll = req.query.all === '1' || req.query.all === 'true';

    if (date) {
      const [result] = await pool.query('DELETE FROM exam_candidates WHERE exam_date = ?', [date]);
      return res.json({ deleted: result.affectedRows });
    }
    if (clearAll) {
      const [result] = await pool.query('DELETE FROM exam_candidates');
      return res.json({ deleted: result.affectedRows });
    }
    return res.status(400).json({ message: 'Vui lòng chỉ định ngày cần xóa.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
